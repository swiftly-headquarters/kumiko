package main

import (
	"context"
	"encoding/json"
	"io/fs"
	"log"
	"os"
	"sync"

	"github.com/swiftly-headquarters/minato/server"
)

type Group struct {
	ID    string `json:"id" proto:"1"`
	Title string `json:"title" proto:"2"`
}

type Component struct {
	Slug        string `json:"slug" proto:"1"`
	Title       string `json:"title" proto:"2"`
	Group       string `json:"group" proto:"3"`
	Visual      bool   `json:"visual" proto:"4"`
	Description string `json:"description" proto:"5"`
}

type Block struct {
	Name        string `json:"name" proto:"1"`
	Title       string `json:"title" proto:"2"`
	Description string `json:"description" proto:"3"`
}

type Field struct {
	Name        string   `json:"name" proto:"1"`
	Kind        string   `json:"kind" enum:"select,boolean,number,text,json" proto:"2"`
	Options     []string `json:"options,omitempty" proto:"3"`
	Def         string   `json:"def,omitempty" proto:"4"`
	Description string   `json:"description,omitempty" proto:"5"`
}

type Part struct {
	Name   string  `json:"name" proto:"1"`
	Fields []Field `json:"fields" proto:"2"`
}

type CatalogEntry struct {
	Slug        string   `json:"slug" proto:"1"`
	Title       string   `json:"title" proto:"2"`
	Group       string   `json:"group" proto:"3"`
	Description string   `json:"description" proto:"4"`
	Parts       []Part   `json:"parts" proto:"5"`
	Presets     []string `json:"presets" proto:"6"`
}

type Catalog struct {
	Groups  []Group        `json:"groups" proto:"1"`
	Entries []CatalogEntry `json:"entries" proto:"2"`
}

type Preset struct {
	Title string          `json:"title" proto:"1"`
	Nodes json.RawMessage `json:"nodes" proto:"2"`
}

type Example struct {
	Demo     string `json:"demo" proto:"1"`
	Title    string `json:"title" proto:"2"`
	Note     string `json:"note,omitempty" proto:"3"`
	Code     string `json:"code" proto:"4"`
	Controls bool   `json:"controls" proto:"5"`
}

type PropRow struct {
	Prop        string `json:"prop" proto:"1"`
	Type        string `json:"type" proto:"2"`
	Default     string `json:"default" proto:"3"`
	Description string `json:"description" proto:"4"`
}

type ComponentDoc struct {
	Examples []Example `json:"examples" proto:"1"`
	Props    []PropRow `json:"props" proto:"2"`
	Markdown string    `json:"markdown" proto:"3"`
}

type RegistryFile struct {
	Path    string `json:"path" proto:"1"`
	Content string `json:"content" proto:"2"`
}

type RegistryItem struct {
	Dependencies         []string       `json:"dependencies" proto:"1"`
	RegistryDependencies []string       `json:"registryDependencies" proto:"2"`
	Files                []RegistryFile `json:"files" proto:"3"`
}

type Docs struct {
	Groups     []Group                 `json:"groups"`
	Components []Component             `json:"components"`
	Blocks     []Block                 `json:"blocks"`
	Catalog    Catalog                 `json:"catalog"`
	Presets    map[string][]Preset     `json:"presets"`
	Docs       map[string]ComponentDoc `json:"docs"`
	Registry   map[string]RegistryItem `json:"registry"`
	Icons      []string                `json:"icons"`

	icons map[string]bool
}

func (d *Docs) component(slug string) *Component {
	for i := range d.Components {
		if d.Components[i].Slug == slug {
			return &d.Components[i]
		}
	}
	return nil
}

func (d *Docs) block(name string) *Block {
	for i := range d.Blocks {
		if d.Blocks[i].Name == name {
			return &d.Blocks[i]
		}
	}
	return nil
}

func (d *Docs) entry(slug string) *CatalogEntry {
	for i := range d.Catalog.Entries {
		if d.Catalog.Entries[i].Slug == slug {
			return &d.Catalog.Entries[i]
		}
	}
	return nil
}

func readDocs(fsys fs.FS) (*Docs, error) {
	b, err := fs.ReadFile(fsys, "dist/docs.json")
	if err != nil {
		return nil, err
	}
	d := &Docs{}
	if err := json.Unmarshal(b, d); err != nil {
		return nil, err
	}
	d.icons = make(map[string]bool, len(d.Icons))
	for _, n := range d.Icons {
		d.icons[n] = true
	}
	return d, nil
}

var loadDocs func() *Docs

func setupDocs(dev bool) {
	if !dev {
		d, err := readDocs(dist)
		if err != nil {
			log.Fatalf("docs data missing (%v): run `npm run build` in web, then rebuild the server", err)
		}
		loadDocs = func() *Docs { return d }
		return
	}
	var (
		mu   sync.Mutex
		d    *Docs
		seen int64
	)
	disk := os.DirFS(".")
	loadDocs = func() *Docs {
		mu.Lock()
		defer mu.Unlock()
		st, err := fs.Stat(disk, "dist/docs.json")
		if err != nil {
			log.Printf("docs data: %v (run `npm run docs` in web)", err)
			return &Docs{}
		}
		if t := st.ModTime().UnixNano(); d == nil || t != seen {
			nd, err := readDocs(disk)
			if err != nil {
				log.Printf("docs data: %v", err)
				return &Docs{}
			}
			d, seen = nd, t
		}
		return d
	}
}

type CatalogOutput struct {
	Body Catalog `proto:"1"`
}

type SlugInput struct {
	Slug string `path:"slug" pattern:"^[a-z0-9-]+$" maxLength:"64" proto:"1"`
}

type PresetsOutput struct {
	Body struct {
		Presets []Preset `json:"presets" proto:"1"`
	} `proto:"1"`
}

type ComponentPage struct {
	Doc     ComponentDoc `json:"doc" proto:"1"`
	Install RegistryItem `json:"install" proto:"2"`
}

type ComponentOutput struct {
	Body ComponentPage `proto:"1"`
}

func registerDocs(api *server.API) {
	tag := func(o *server.Operation) { o.Tags = []string{"docs"} }
	server.Get(api, "/api/catalog", func(context.Context, *struct{}) (*CatalogOutput, error) {
		return &CatalogOutput{Body: loadDocs().Catalog}, nil
	}, tag, func(o *server.Operation) {
		o.OperationID = "get-catalog"
		o.Summary = "Components, their parts and editable props, for the page builder"
	})

	server.Get(api, "/api/presets/{slug}", func(_ context.Context, in *SlugInput) (*PresetsOutput, error) {
		p, ok := loadDocs().Presets[in.Slug]
		if !ok {
			return nil, server.Error404("no component " + in.Slug)
		}
		out := &PresetsOutput{}
		out.Body.Presets = p
		return out, nil
	}, tag, func(o *server.Operation) {
		o.OperationID = "get-presets"
		o.Summary = "A component's docs examples as builder node trees"
		o.Errors = []int{404}
	})

	server.Get(api, "/api/components/{slug}", func(_ context.Context, in *SlugInput) (*ComponentOutput, error) {
		d := loadDocs()
		doc, ok := d.Docs[in.Slug]
		if !ok {
			return nil, server.Error404("no component " + in.Slug)
		}
		return &ComponentOutput{Body: ComponentPage{Doc: doc, Install: d.Registry[in.Slug]}}, nil
	}, tag, func(o *server.Operation) {
		o.OperationID = "get-component"
		o.Summary = "A component page: examples with source, props table, markdown and install files"
		o.Errors = []int{404}
	})

	server.Get(api, "/api/registry/{name}", func(_ context.Context, in *NameInput) (*RegistryItemOutput, error) {
		item, ok := loadDocs().Registry[in.Name]
		if !ok {
			return nil, server.Error404("no registry item " + in.Name)
		}
		return &RegistryItemOutput{Body: item}, nil
	}, tag, func(o *server.Operation) {
		o.OperationID = "get-registry-item"
		o.Summary = "A registry item's dependencies and source files, as /r/{name}.json ships them"
		o.Errors = []int{404}
	})
}

type NameInput struct {
	Name string `path:"name" pattern:"^[a-z0-9-]+$" maxLength:"64" proto:"1"`
}

type RegistryItemOutput struct {
	Body RegistryItem `proto:"1"`
}
