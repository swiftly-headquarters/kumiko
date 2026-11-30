package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"slices"
	"strings"

	"github.com/google/jsonschema-go/jsonschema"
	sdk "github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/swiftly-headquarters/minato/server"
)

const pageFormat = `A page is one JSON node tree. A node is one of:
- a component: { "m": "@/components/ui/<slug>", "n": "<ExportName>", "p": { props }, "c": [children] }
- an icon: { "m": "lucide-react", "n": "<IconName>Icon", "p": { "className": "size-4" } }
- a chart part: { "m": "recharts", "n": "<Name>", "p": { props } }
- a plain element: { "n": "<tag>", "p": { "className": "..." }, "c": [children] }, tags: div span p section header footer main nav article aside h1-h6 ul ol li a img strong em small code pre blockquote figure label hr table parts
- text: { "t": "Hello" }
Props are JSON. A prop that takes JSX (for example render) is { "$jsx": node }. Style with Tailwind in className.
Plain elements take only className, style, id, role, title, alt, src, href, target, rel, type, width, height, aria-* and data-*. No event handlers.
The root is usually { "n": "div", "p": { "className": "flex min-h-svh flex-col gap-6 p-6" }, "c": [...] }. Ids are optional.`

var rechartsExports = toSet(`Area AreaChart Bar BarChart Brush CartesianAxis CartesianGrid
	Cell ComposedChart Cross Curve Customized DefaultLegendContent
	DefaultTooltipContent Dot ErrorBar Funnel FunnelChart Label
	LabelList Layer Legend Line LineChart Pie PieChart
	PolarAngleAxis PolarGrid PolarRadiusAxis Polygon Radar RadarChart
	RadialBar RadialBarChart Rectangle ReferenceArea ReferenceDot
	ReferenceLine ResponsiveContainer Sankey Scatter ScatterChart
	Sector SunburstChart Surface Symbols Text Tooltip Trapezoid
	Treemap XAxis YAxis ZAxis`)

var lucideAffix = regexp.MustCompile(`^Lucide|Icon$`)

func unknownNames(d *Docs, root Node) []string {
	parts := map[string][]string{}
	for _, e := range d.Catalog.Entries {
		for _, p := range e.Parts {
			parts[UI+e.Slug] = append(parts[UI+e.Slug], p.Name)
		}
	}
	var out []string
	add := func(s string) {
		if !slices.Contains(out, s) {
			out = append(out, s)
		}
	}
	walk(root, func(n Node) {
		m, name := str(n, "m"), str(n, "n")
		switch {
		case strings.HasPrefix(m, UI):
			names, ok := parts[m]
			if !ok {
				add("module " + m)
			} else if !slices.Contains(names, name) {
				add(fmt.Sprintf("%s in %s (has %s)", name, m, strings.Join(names, ", ")))
			}
		case m == ICONS && !d.icons[name] && !d.icons[lucideAffix.ReplaceAllString(name, "")]:
			add("icon " + name)
		case m == CHARTS && !rechartsExports[name]:
			add("chart " + name)
		}
	})
	return out
}

type mcpParam struct {
	name, typ, desc string
	required        bool
}

type mcpTool struct {
	name, title, desc string
	readOnly          bool
	params            []mcpParam
	run               func(d *Docs, a map[string]any, origin string) (string, error)
}

type toolError string

func (e toolError) Error() string { return string(e) }

func jsonText(v any) string { return string(marshalJS(v)) }

func noComponent(slug string) error {
	return toolError(fmt.Sprintf("No component %q. Call list_components for the slugs.", slug))
}

var slugParam = mcpParam{"slug", "string", "Component slug from list_components", true}

var tools = []mcpTool{
	{
		name: "list_components", title: "List components", readOnly: true,
		desc: "Lists every Kumiko UI component with its slug, group, description and parts. Call get_component for props and examples.",
		run: func(d *Docs, _ map[string]any, _ string) (string, error) {
			var groups []string
			for _, g := range d.Catalog.Groups {
				lines := []string{"## " + g.Title}
				for _, e := range d.Catalog.Entries {
					if e.Group != g.ID {
						continue
					}
					names := make([]string, len(e.Parts))
					for i, p := range e.Parts {
						names[i] = p.Name
					}
					lines = append(lines, fmt.Sprintf("- %s: %s Parts: %s", e.Slug, e.Description, strings.Join(names, ", ")))
				}
				groups = append(groups, strings.Join(lines, "\n"))
			}
			return strings.Join(groups, "\n\n") + "\n\n" + pageFormat, nil
		},
	},
	{
		name: "get_component", title: "Get component", readOnly: true,
		desc:   "Returns a component's parts, their props with allowed values, and example node trees taken from the docs. Copy the examples' structure.",
		params: []mcpParam{{"slug", "string", "Component slug from list_components, for example card", true}},
		run: func(d *Docs, a map[string]any, _ string) (string, error) {
			slug := a["slug"].(string)
			e := d.entry(slug)
			if e == nil {
				return "", noComponent(slug)
			}
			return jsonText(struct {
				Module      string   `json:"module"`
				Description string   `json:"description"`
				Parts       []Part   `json:"parts"`
				Examples    []Preset `json:"examples"`
			}{UI + slug, e.Description, e.Parts, d.Presets[slug]}), nil
		},
	},
	{
		name: "build_page", title: "Build page",
		desc:   "Checks a page and returns a link that opens it, a link to edit it in the builder, the shadcn install command and the page source.\n\n" + pageFormat,
		params: []mcpParam{{"page", "object", "Root node of the page", true}},
		run: func(d *Docs, a map[string]any, origin string) (string, error) {
			page := a["page"]
			if !valid(page) {
				return "", toolError("The page is not valid or uses something the builder does not allow.\n\n" + pageFormat)
			}
			if missing := unknownNames(d, page.(Node)); len(missing) > 0 {
				return "", toolError("Unknown names: " + strings.Join(missing, "; "))
			}
			hash := encode(page.(Node))
			back, err := read(hash)
			if err != nil {
				return "", toolError("The page did not survive encoding.")
			}
			out := []string{"View: " + origin + "/builder/view#" + hash, "Edit: " + origin + "/builder#" + hash}
			if len(hash) > 1900 {
				out = append(out, "Note: the link is long; chat apps may cut it short.")
			}
			if args := installArgs(back, REGISTRY); args != "" {
				out = append(out, "Install: npx shadcn@latest add "+args)
			} else {
				out = append(out, "Install: nothing, plain HTML only.")
			}
			return strings.Join(append(out, "Code:\n"+toCode(back)), "\n\n"), nil
		},
	},
	{
		name: "get_component_docs", title: "Get component docs", readOnly: true,
		desc:   "Returns a component's docs: install command, dependencies, API props table and every usage example as source code. Use get_source for the component's own source.",
		params: []mcpParam{slugParam},
		run: func(d *Docs, a map[string]any, origin string) (string, error) {
			slug := a["slug"].(string)
			c := d.component(slug)
			if c == nil {
				return "", noComponent(slug)
			}
			type example struct {
				Title string `json:"title"`
				Note  string `json:"note,omitempty"`
				Code  string `json:"code"`
			}
			out := struct {
				Title                string    `json:"title"`
				Description          string    `json:"description"`
				Docs                 string    `json:"docs"`
				Install              string    `json:"install"`
				Dependencies         any       `json:"dependencies,omitempty"`
				RegistryDependencies any       `json:"registryDependencies,omitempty"`
				Props                []PropRow `json:"props"`
				Examples             []example `json:"examples"`
			}{
				Title: c.Title, Description: c.Description,
				Docs:     origin + "/components/" + slug,
				Install:  "npx shadcn@latest add " + REGISTRY + "/r/" + slug + ".json",
				Examples: []example{},
			}
			if item, ok := d.Registry[slug]; ok {
				out.Dependencies, out.RegistryDependencies = item.Dependencies, item.RegistryDependencies
			}
			doc := d.Docs[slug]
			out.Props = doc.Props
			for _, ex := range doc.Examples {
				out.Examples = append(out.Examples, example{ex.Title, ex.Note, ex.Code})
			}
			return jsonText(out), nil
		},
	},
	{
		name: "list_blocks", title: "List blocks", readOnly: true,
		desc: "Lists the ready-made layouts (blocks) with name and description. Call get_block for details.",
		run: func(d *Docs, _ map[string]any, _ string) (string, error) {
			lines := make([]string, len(d.Blocks))
			for i, b := range d.Blocks {
				lines[i] = fmt.Sprintf("- %s: %s. %s", b.Name, b.Title, b.Description)
			}
			return strings.Join(lines, "\n"), nil
		},
	},
	{
		name: "get_block", title: "Get block", readOnly: true,
		desc:   "Returns a block's install command, preview link, dependencies and file list. Use get_source for the code.",
		params: []mcpParam{{"name", "string", "Block name from list_blocks, for example dashboard-01", true}},
		run: func(d *Docs, a map[string]any, origin string) (string, error) {
			name := a["name"].(string)
			b := d.block(name)
			if b == nil {
				return "", toolError(fmt.Sprintf("No block %q. Call list_blocks for the names.", name))
			}
			out := struct {
				Title                string `json:"title"`
				Description          string `json:"description"`
				Preview              string `json:"preview"`
				Docs                 string `json:"docs"`
				Install              string `json:"install"`
				Dependencies         any    `json:"dependencies,omitempty"`
				RegistryDependencies any    `json:"registryDependencies,omitempty"`
				Files                any    `json:"files,omitempty"`
			}{
				Title: b.Title, Description: b.Description,
				Preview: origin + "/view/" + name,
				Docs:    origin + "/blocks#" + name,
				Install: "npx shadcn@latest add " + REGISTRY + "/r/" + name + ".json",
			}
			if item, ok := d.Registry[name]; ok {
				files := make([]string, len(item.Files))
				for i, f := range item.Files {
					files[i] = f.Path
				}
				out.Dependencies, out.RegistryDependencies, out.Files = item.Dependencies, item.RegistryDependencies, files
			}
			return jsonText(out), nil
		},
	},
	{
		name: "get_source", title: "Get source", readOnly: true,
		desc: "Returns the source files of a component or block, as shipped by the registry.",
		params: []mcpParam{
			{"name", "string", "Component slug or block name", true},
			{"file", "string", "Only files whose path contains this text", false},
		},
		run: func(d *Docs, a map[string]any, _ string) (string, error) {
			name := a["name"].(string)
			file, _ := a["file"].(string)
			if d.component(name) == nil && d.block(name) == nil {
				return "", toolError(fmt.Sprintf("No component or block %q.", name))
			}
			item, ok := d.Registry[name]
			if !ok {
				return "", toolError(fmt.Sprintf("No source for %q.", name))
			}
			var out, all []string
			for _, f := range item.Files {
				all = append(all, f.Path)
				if strings.Contains(f.Path, file) {
					out = append(out, "// "+f.Path+"\n"+f.Content)
				}
			}
			if len(out) == 0 {
				return "", toolError(fmt.Sprintf("No file matches %q. Files: %s", file, strings.Join(all, ", ")))
			}
			return strings.Join(out, "\n\n"), nil
		},
	},
}

func (t mcpTool) schema() *jsonschema.Schema {
	s := &jsonschema.Schema{Type: "object", Properties: map[string]*jsonschema.Schema{}}
	for _, p := range t.params {
		s.Properties[p.name] = &jsonschema.Schema{Type: p.typ, Description: p.desc}
		if p.required {
			s.Required = append(s.Required, p.name)
		}
	}
	return s
}

func (t mcpTool) check(a map[string]any) error {
	for _, p := range t.params {
		v, ok := a[p.name]
		if !ok || v == nil {
			if p.required {
				return toolError(fmt.Sprintf("Invalid arguments: %q is required.", p.name))
			}
			delete(a, p.name)
			continue
		}
		okType := false
		switch p.typ {
		case "string":
			_, okType = v.(string)
		case "object":
			_, okType = v.(map[string]any)
		}
		if !okType {
			return toolError(fmt.Sprintf("Invalid arguments: %q must be a %s.", p.name, p.typ))
		}
	}
	return nil
}

func result(text string, isError bool) *sdk.CallToolResult {
	r := &sdk.CallToolResult{Content: []sdk.Content{&sdk.TextContent{Text: text}}}
	r.IsError = isError
	return r
}

func newMCPServer(origin string) *sdk.Server {
	s := sdk.NewServer(&sdk.Implementation{Name: "kumiko", Version: "0.0.1"}, nil)
	for _, t := range tools {
		tool := &sdk.Tool{Name: t.name, Title: t.title, Description: t.desc, InputSchema: t.schema()}
		if t.readOnly {
			tool.Annotations = &sdk.ToolAnnotations{ReadOnlyHint: true}
		}
		s.AddTool(tool, func(_ context.Context, req *sdk.CallToolRequest) (*sdk.CallToolResult, error) {
			a := map[string]any{}
			if len(req.Params.Arguments) > 0 {
				if err := json.Unmarshal(req.Params.Arguments, &a); err != nil {
					return result("Invalid arguments: "+err.Error(), true), nil
				}
			}
			if err := t.check(a); err != nil {
				return result(err.Error(), true), nil
			}
			out, err := t.run(loadDocs(), a, origin)
			if err != nil {
				return result(err.Error(), true), nil
			}
			return result(out, false), nil
		})
	}
	return s
}

var mcpHosts = map[string]bool{"localhost": true, "127.0.0.1": true, "::1": true, "kumiko.swiftlylabs.net": true}

func hostname(hostport string) string {
	if h, _, err := net.SplitHostPort(hostport); err == nil {
		hostport = h
	}
	return strings.ToLower(strings.Trim(hostport, "[]"))
}

func requestOrigin(r *http.Request) string {
	scheme := "http"
	if r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https" {
		scheme = "https"
	}
	return scheme + "://" + r.Host
}

func registerMCP(api *server.API) {
	h := sdk.NewStreamableHTTPHandler(func(r *http.Request) *sdk.Server {
		return newMCPServer(requestOrigin(r))
	}, &sdk.StreamableHTTPOptions{
		Stateless:                  true,
		JSONResponse:               true,
		DisableLocalhostProtection: true,
	})
	server.Handle(api, "/mcp", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !mcpHosts[hostname(r.Host)] {
			server.WriteError(w, server.Error403("host not allowed"))
			return
		}
		if o := r.Header.Get("Origin"); o != "" {
			u, err := url.Parse(o)
			if err != nil || !mcpHosts[strings.ToLower(u.Hostname())] {
				server.WriteError(w, server.Error403("origin not allowed"))
				return
			}
		}
		h.ServeHTTP(w, r)
	}))
}
