package main

import (
	"bytes"
	"html"
	"io/fs"
	"log"
	"net/http"
	"path"
	"strings"

	"github.com/swiftly-headquarters/minato/web"
)

const (
	siteName        = "Kumiko"
	siteDescription = "Components built on Base UI and Motion, for SwiftlyLabs."
)

var titles = map[string]string{
	"/":              "",
	"/components":    "Components",
	"/blocks":        "Blocks",
	"/accessibility": "Accessibility",
	"/contributing":  "Contributing",
	"/skill":         "Design skill",
	"/builder":       "Page builder",
	"/builder/view":  "Page preview",
	"/create":        "Create a theme",
}

func seo(p string) (title, description string, ok bool) {
	description = siteDescription
	if t, ok := titles[p]; ok {
		if p == "/blocks" {
			description = "Ready-made layouts built from Kumiko components."
		}
		return t, description, true
	}
	d := loadDocs()
	if slug, ok := strings.CutPrefix(p, "/components/"); ok {
		if c := d.component(slug); c != nil {
			return c.Title, c.Description, true
		}
	}
	if name, ok := strings.CutPrefix(p, "/view/"); ok && d.block(name) != nil {
		return "", description, true
	}
	return "Not found", description, false
}

func seoTags(p string) ([]byte, int) {
	title, description, ok := seo(p)
	full := siteName
	if title != "" {
		full = title + " - " + siteName
	}
	status := http.StatusOK
	if !ok {
		status = http.StatusNotFound
	}
	return []byte("<title>" + html.EscapeString(full) + "</title>\n" +
		`    <meta name="description" content="` + html.EscapeString(description) + `" />`), status
}

func isPage(r *http.Request) bool {
	return (r.Method == http.MethodGet || r.Method == http.MethodHead) &&
		path.Ext(r.URL.Path) == "" && !strings.HasPrefix(r.URL.Path, "/api/")
}

func webApp(dev bool) http.Handler {
	if dev {
		h, err := web.Proxy("http://localhost:5173")
		if err != nil {
			log.Fatal(err)
		}
		return h
	}
	build, err := fs.Sub(dist, "dist/web")
	if err != nil {
		log.Fatal(err)
	}
	index, err := fs.ReadFile(build, "index.html")
	if err != nil || !bytes.Contains(index, []byte("<!--seo-->")) {
		log.Fatal("the web app is not built into server/dist/web: run `npm run build` in web, then rebuild the server")
	}
	files := web.Static(build, web.Config{Immutable: "/assets/"})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !isPage(r) {
			files.ServeHTTP(w, r)
			return
		}
		p := path.Clean("/" + r.URL.Path)
		tags, status := seoTags(p)
		h := w.Header()
		h.Set("Content-Type", "text/html; charset=utf-8")
		h.Set("Cache-Control", "no-cache")
		w.WriteHeader(status)
		w.Write(bytes.Replace(index, []byte("<!--seo-->"), tags, 1))
	})
}
