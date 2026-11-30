package main

import (
	"bytes"
	"compress/flate"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"regexp"
	"slices"
	"sort"
	"strings"
	"unicode/utf16"
)

const (
	UI       = "@/components/ui/"
	ICONS    = "lucide-react"
	CHARTS   = "recharts"
	REGISTRY = "https://kumiko.swiftlylabs.net"

	maxDecompressedBytes = 1024 * 1024
	maxDepth             = 64
	maxNodes             = 2000
)

type Node = map[string]any

var (
	safeTags = toSet("div span p section header footer main nav article aside h1 h2 h3 h4 h5 h6 " +
		"ul ol li a img strong em b i u s small mark code pre kbd blockquote figure " +
		"figcaption label br hr table thead tbody tfoot tr th td caption")
	unsafeProp = regexp.MustCompile(`(?i)^on|^dangerouslysetinnerhtml$|^srcdoc$|^ref$|^key$|^is$|^formaction$|^action$`)
	plainProp  = regexp.MustCompile(`^(className|style|id|role|title|alt|src|href|target|rel|type|lang|dir|width|height|colSpan|rowSpan|aria-[\w-]+|data-[\w-]+)$`)
	urlProps   = regexp.MustCompile(`(?i)^(href|src|srcset|poster|action|formaction|xlinkhref|cite|ping|to|from)$`)
	scriptURL  = regexp.MustCompile(`(?i)^(javascript|vbscript):`)
	okScheme   = regexp.MustCompile(`(?i)^(https?|mailto|tel):`)
	anyScheme  = regexp.MustCompile(`^[^/?#]*:`)
	uiModule   = regexp.MustCompile(`^` + regexp.QuoteMeta(UI) + `[a-z0-9-]+$`)
	ident      = regexp.MustCompile(`^[A-Za-z_$][\w$]*$`)
	propKey    = regexp.MustCompile(`^[A-Za-z_$][\w$-]*$`)
	specialTxt = regexp.MustCompile(`[{}<>]`)
)

func toSet(s string) map[string]bool {
	m := map[string]bool{}
	for _, w := range strings.Fields(s) {
		m[w] = true
	}
	return m
}

func isSafeTag(tag string) bool  { return safeTags[tag] }
func isSafeProp(key string) bool { return !unsafeProp.MatchString(key) }
func isPlainProp(key string) bool {
	return plainProp.MatchString(key)
}
func isSafeModule(m string) bool { return m == ICONS || m == CHARTS || uiModule.MatchString(m) }

func isSafeValue(v any, key string) bool {
	str, ok := v.(string)
	if !ok {
		return true
	}
	s := strings.Map(func(r rune) rune {
		if r <= ' ' {
			return -1
		}
		return r
	}, str)
	if scriptURL.MatchString(s) {
		return false
	}
	return !urlProps.MatchString(key) || okScheme.MatchString(s) || !anyScheme.MatchString(s)
}

func jsxOf(v any) (Node, bool) {
	m, ok := v.(map[string]any)
	if !ok {
		return nil, false
	}
	if _, has := m["$jsx"]; !has {
		return nil, false
	}
	n, _ := m["$jsx"].(map[string]any)
	return n, true
}

func validValue(v any, depth int, nodes *int) bool {
	if depth > maxDepth {
		return false
	}
	if m, ok := v.(map[string]any); ok {
		if _, has := m["$jsx"]; has {
			return validNode(m["$jsx"], depth+1, nodes)
		}
		for _, x := range m {
			if !validValue(x, depth+1, nodes) {
				return false
			}
		}
		return true
	}
	if a, ok := v.([]any); ok {
		for _, x := range a {
			if !validValue(x, depth+1, nodes) {
				return false
			}
		}
	}
	return true
}

func validNode(v any, depth int, nodes *int) bool {
	*nodes++
	if depth > maxDepth || *nodes > maxNodes {
		return false
	}
	n, ok := v.(map[string]any)
	if !ok {
		return false
	}
	if _, ok := n["t"].(string); ok {
		return true
	}
	name, ok := n["n"].(string)
	if !ok {
		return false
	}
	if mv, has := n["m"]; !has {
		if !isSafeTag(name) {
			return false
		}
	} else if m, ok := mv.(string); !ok || !isSafeModule(m) || !ident.MatchString(name) {
		return false
	}
	if pv, has := n["p"]; has {
		p, ok := pv.(map[string]any)
		if !ok {
			return false
		}
		for k, x := range p {
			if !propKey.MatchString(k) || !validValue(x, depth+1, nodes) {
				return false
			}
		}
	}
	if cv, has := n["c"]; has {
		c, ok := cv.([]any)
		if !ok {
			return false
		}
		for _, k := range c {
			if !validNode(k, depth+1, nodes) {
				return false
			}
		}
	}
	return true
}

func valid(v any) bool {
	nodes := 0
	return validNode(v, 0, &nodes)
}

func marshalJS(v any) []byte {
	var b bytes.Buffer
	enc := json.NewEncoder(&b)
	enc.SetEscapeHTML(false)
	enc.Encode(v)
	return bytes.TrimRight(b.Bytes(), "\n")
}

func stripIDs(n Node) Node {
	out := Node{}
	for k, v := range n {
		switch k {
		case "id":
		case "p":
			out[k] = mapValue(v, stripIDs)
		case "c":
			if c, ok := v.([]any); ok {
				kids := make([]any, len(c))
				for i, x := range c {
					if xn, ok := x.(map[string]any); ok {
						kids[i] = stripIDs(xn)
					} else {
						kids[i] = x
					}
				}
				out[k] = kids
			} else {
				out[k] = v
			}
		default:
			out[k] = v
		}
	}
	return out
}

func mapValue(v any, f func(Node) Node) any {
	if n, ok := jsxOf(v); ok {
		if n == nil {
			return v
		}
		return map[string]any{"$jsx": f(n)}
	}
	switch t := v.(type) {
	case []any:
		out := make([]any, len(t))
		for i, x := range t {
			out[i] = mapValue(x, f)
		}
		return out
	case map[string]any:
		out := make(map[string]any, len(t))
		for k, x := range t {
			out[k] = mapValue(x, f)
		}
		return out
	}
	return v
}

func encode(root Node) string {
	var z bytes.Buffer
	w, _ := flate.NewWriter(&z, flate.DefaultCompression)
	w.Write(marshalJS(stripIDs(root)))
	w.Close()
	return base64.RawURLEncoding.EncodeToString(z.Bytes())
}

var (
	errBroken = errors.New("broken")
	errUnsafe = errors.New("unsafe")
)

func read(s string) (Node, error) {
	z, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(s, "="))
	if err != nil {
		return nil, errBroken
	}
	r := flate.NewReader(bytes.NewReader(z))
	defer r.Close()
	b, err := io.ReadAll(io.LimitReader(r, maxDecompressedBytes+1))
	if err != nil || len(b) > maxDecompressedBytes {
		return nil, errBroken
	}
	var root any
	if json.Unmarshal(b, &root) != nil {
		return nil, errBroken
	}
	if !valid(root) {
		if _, ok := root.(map[string]any); ok {
			return nil, errUnsafe
		}
		return nil, errBroken
	}
	return root.(map[string]any), nil
}

func walk(n Node, f func(Node)) {
	f(n)
	var value func(any)
	value = func(v any) {
		if j, ok := jsxOf(v); ok {
			if j != nil {
				walk(j, f)
			}
			return
		}
		switch t := v.(type) {
		case []any:
			for _, x := range t {
				value(x)
			}
		case map[string]any:
			for _, x := range t {
				value(x)
			}
		}
	}
	value(n["p"])
	for _, k := range children(n) {
		walk(k, f)
	}
}

func children(n Node) []Node {
	c, _ := n["c"].([]any)
	out := make([]Node, 0, len(c))
	for _, x := range c {
		if k, ok := x.(map[string]any); ok {
			out = append(out, k)
		}
	}
	return out
}

func str(n Node, k string) string { s, _ := n[k].(string); return s }

func slugs(root Node) []string {
	set := map[string]bool{}
	walk(root, func(n Node) {
		if m := str(n, "m"); m != "" && isSafeModule(m) && strings.HasPrefix(m, UI) {
			set[m[len(UI):]] = true
		}
	})
	out := make([]string, 0, len(set))
	for s := range set {
		out = append(out, s)
	}
	sort.Strings(out)
	return out
}

func installArgs(root Node, base string) string {
	var out []string
	for _, s := range slugs(root) {
		out = append(out, base+"/r/"+s+".json")
	}
	return strings.Join(out, " ")
}

func jsLen(s string) int { return len(utf16.Encode([]rune(s))) }

func textOut(t string) string {
	if specialTxt.MatchString(t) || t != strings.TrimSpace(t) || t == "" {
		return "{" + string(marshalJS(t)) + "}"
	}
	return t
}

// shortcut: props come out sorted by key, not in authoring order; switch to an ordered decoder if that matters.
func sortedKeys(m map[string]any) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

func literal(v any, ind string) string {
	if n, ok := jsxOf(v); ok && n != nil {
		return strings.TrimLeft(jsx(n, ind), " \t\n")
	}
	inner := ind + "  "
	switch t := v.(type) {
	case []any:
		if len(t) == 0 {
			return "[]"
		}
		flat := true
		for _, x := range t {
			switch x.(type) {
			case []any, map[string]any:
				flat = false
			}
		}
		parts := make([]string, len(t))
		if flat {
			for i, x := range t {
				parts[i] = string(marshalJS(x))
			}
			return "[" + strings.Join(parts, ", ") + "]"
		}
		for i, x := range t {
			parts[i] = inner + literal(x, inner)
		}
		return "[\n" + strings.Join(parts, ",\n") + ",\n" + ind + "]"
	case map[string]any:
		if len(t) == 0 {
			return "{}"
		}
		var parts []string
		for _, k := range sortedKeys(t) {
			key := k
			if !ident.MatchString(k) {
				key = string(marshalJS(k))
			}
			parts = append(parts, inner+key+": "+literal(t[k], inner))
		}
		return "{\n" + strings.Join(parts, ",\n") + ",\n" + ind + "}"
	}
	return string(marshalJS(v))
}

func attr(k string, v any, ind string) string {
	if v == true {
		return k
	}
	if s, ok := v.(string); ok {
		if strings.ContainsAny(s, "\"\n") {
			return k + "={" + string(marshalJS(s)) + "}"
		}
		return k + `="` + s + `"`
	}
	return k + "={" + literal(v, ind) + "}"
}

func jsx(n Node, ind string) string {
	if t, ok := n["t"].(string); ok {
		return ind + textOut(t)
	}
	name := str(n, "n")
	p, _ := n["p"].(map[string]any)
	var keys []string
	for _, k := range sortedKeys(p) {
		v := p[k]
		if isSafeProp(k) && (str(n, "m") != "" || isPlainProp(k)) && isSafeValue(v, k) {
			keys = append(keys, k)
		}
	}
	oneLine := "<" + name
	split := false
	for _, k := range keys {
		a := attr(k, p[k], ind)
		oneLine += " " + a
		split = split || strings.Contains(a, "\n")
	}
	split = split || jsLen(ind)+jsLen(oneLine) > 80
	open := oneLine
	if split {
		lines := make([]string, len(keys))
		for i, k := range keys {
			lines[i] = ind + "  " + attr(k, p[k], ind+"  ")
		}
		open = "<" + name + "\n" + strings.Join(lines, "\n") + "\n" + ind
	}
	kids := children(n)
	if len(kids) == 0 {
		if split {
			return ind + open + "/>"
		}
		return ind + open + " />"
	}
	if t, ok := kids[0]["t"].(string); ok && len(kids) == 1 && !split {
		one := ind + open + ">" + textOut(t) + "</" + name + ">"
		if jsLen(one) <= 80 {
			return one
		}
	}
	lines := make([]string, len(kids))
	for i, k := range kids {
		lines[i] = jsx(k, ind+"  ")
	}
	return ind + open + ">\n" + strings.Join(lines, "\n") + "\n" + ind + "</" + name + ">"
}

func toCode(root Node) string {
	imports := map[string]map[string]bool{}
	walk(root, func(n Node) {
		m, name := str(n, "m"), str(n, "n")
		if m != "" && name != "" && isSafeModule(m) && ident.MatchString(name) {
			if imports[m] == nil {
				imports[m] = map[string]bool{}
			}
			imports[m][name] = true
		}
	})
	mods := make([]string, 0, len(imports))
	for m := range imports {
		mods = append(mods, m)
	}
	slices.SortFunc(mods, func(a, b string) int {
		pa, pb := strings.HasPrefix(a, "@/"), strings.HasPrefix(b, "@/")
		if pa != pb {
			if pa {
				return 1
			}
			return -1
		}
		return strings.Compare(a, b)
	})
	var lines []string
	for _, m := range mods {
		list := make([]string, 0, len(imports[m]))
		for x := range imports[m] {
			list = append(list, x)
		}
		sort.Strings(list)
		one := "import { " + strings.Join(list, ", ") + ` } from "` + m + `"`
		if jsLen(one) <= 80 {
			lines = append(lines, one)
			continue
		}
		for i, x := range list {
			list[i] = "  " + x + ","
		}
		lines = append(lines, "import {\n"+strings.Join(list, "\n")+"\n} from \""+m+"\"")
	}
	head := ""
	if imports[CHARTS] != nil {
		head = "\"use client\"\n\n"
	}
	sep := ""
	if len(lines) > 0 {
		sep = "\n\n"
	}
	return head + strings.Join(lines, "\n") + sep +
		"export default function Page() {\n  return (\n" + jsx(root, "    ") + "\n  )\n}\n"
}
