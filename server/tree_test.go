package main

import (
	"bytes"
	"compress/flate"
	"encoding/base64"
	"encoding/json"
	"errors"
	"regexp"
	"slices"
	"strings"
	"testing"
)

func node(t *testing.T, s string) Node {
	t.Helper()
	var n Node
	if err := json.Unmarshal([]byte(s), &n); err != nil {
		t.Fatal(err)
	}
	return n
}

const testPage = `{"id":"a","n":"div","p":{"className":"flex flex-col gap-4"},"c":[
	{"id":"b","m":"@/components/ui/card","n":"Card","c":[
		{"m":"@/components/ui/card","n":"CardTitle","c":[{"t":"Hello {you}"}]},
		{"m":"@/components/ui/dialog","n":"DialogTrigger","p":{"render":{"$jsx":{"id":"x","m":"@/components/ui/button","n":"Button","p":{"variant":"outline"}}}},"c":[{"t":"Open"}]}]},
	{"m":"lucide-react","n":"StarIcon","p":{"aria-hidden":true}}]}`

func TestCode(t *testing.T) {
	page := node(t, testPage)
	if got := slugs(page); !slices.Equal(got, []string{"button", "card", "dialog"}) {
		t.Fatalf("slugs = %v", got)
	}
	if got := installArgs(page, REGISTRY); got != REGISTRY+"/r/button.json "+REGISTRY+"/r/card.json "+REGISTRY+"/r/dialog.json" {
		t.Fatalf("installArgs = %q", got)
	}
	code := toCode(page)
	for _, re := range []string{
		`^import \{ StarIcon \} from "lucide-react"\nimport \{ Button \} from "@/components/ui/button"`,
		`import \{ Card, CardTitle \} from "@/components/ui/card"`,
		`<CardTitle>\{"Hello \{you\}"\}</CardTitle>`,
		`<DialogTrigger render=\{<Button variant="outline" />\}>\n\s+Open\n\s+</DialogTrigger>`,
		`<StarIcon aria-hidden />`,
	} {
		if !regexp.MustCompile(re).MatchString(code) {
			t.Errorf("code does not match %s:\n%s", re, code)
		}
	}

	hash := encode(page)
	back, err := read(hash)
	if err != nil || toCode(back) != code {
		t.Fatalf("round trip: %v\n%s", err, toCode(back))
	}
	if strings.Contains(string(marshalJS(back)), `"id"`) {
		t.Errorf("ids survived encoding: %s", marshalJS(back))
	}
}

func TestSafety(t *testing.T) {
	for _, c := range []struct {
		got, want bool
	}{
		{isSafeProp("onClick"), false},
		{isSafeProp("dangerouslySetInnerHTML"), false},
		{isSafeProp("formAction"), false},
		{isSafeProp("className"), true},
		{isSafeTag("SCRIPT"), false},
		{isSafeTag("animate"), false},
		{isSafeTag("x-widget"), false},
		{isSafeTag("section"), true},
		{isSafeValue(" java\tscript:alert(1)", ""), false},
		{isSafeValue("VBScript:x", ""), false},
		{isSafeValue("https://example.com", ""), true},
		{isSafeValue(42.0, ""), true},
		{isSafeValue("data:text/html,x", "href"), false},
		{isSafeValue("data:text/html,x", "alt"), true},
		{isSafeValue("https://a.b/c?d=e:f", "href"), true},
		{isSafeValue("/docs#x:y", "href"), true},
		{isSafeValue("mailto:a@b.c", "href"), true},
		{isPlainProp("aria-label"), true},
		{isPlainProp("formAction"), false},
		{isSafeModule("@/components/ui/../../app"), false},
		{isSafeModule("@/components/ui/card"), true},
	} {
		if c.got != c.want {
			t.Errorf("case %+v", c)
		}
	}

	bad := func(child string) error {
		_, err := read(encode(node(t, `{"n":"div","c":[`+child+`]}`)))
		return err
	}
	if err := bad(`{"m":"@/components/ui/card","n":"Card"}`); err != nil {
		t.Errorf("good child rejected: %v", err)
	}
	for _, child := range []string{
		`{"m":"@/components/ui/x.json https://evil/x","n":"Card"}`,
		`{"m":"@/components/ui/card","n":"Card} from 'x'; evil(); //"}`,
		`{"n":"svg"}`,
		`{"n":"div","p":{"a b=1 onClick":"x"}}`,
		`{"n":"div","p":{"render":{"$jsx":{"m":"evil","n":"X"}}}}`,
	} {
		if err := bad(child); !errors.Is(err, errUnsafe) {
			t.Errorf("%s: got %v, want unsafe", child, err)
		}
	}
	if _, err := read("not-a-design"); !errors.Is(err, errBroken) {
		t.Errorf("garbage: got %v, want broken", err)
	}
}

func TestReadSizeCap(t *testing.T) {
	text := `{"t":"` + strings.Repeat("a", maxDecompressedBytes) + `"}`
	var z bytes.Buffer
	w, _ := flate.NewWriter(&z, flate.BestCompression)
	w.Write([]byte(text))
	w.Close()
	if _, err := read(base64.RawURLEncoding.EncodeToString(z.Bytes())); !errors.Is(err, errBroken) {
		t.Fatalf("oversized payload: got %v, want broken", err)
	}
}

func TestUnknownNames(t *testing.T) {
	d := &Docs{
		Catalog: Catalog{Entries: []CatalogEntry{{Slug: "card", Parts: []Part{{Name: "Card"}}}}},
		icons:   map[string]bool{"Star": true},
	}
	got := unknownNames(d, node(t, `{"n":"div","c":[
		{"m":"@/components/ui/card","n":"Card"},
		{"m":"@/components/ui/card","n":"CardNope"},
		{"m":"@/components/ui/nope","n":"X"},
		{"m":"lucide-react","n":"StarIcon"},
		{"m":"lucide-react","n":"NopeIcon"},
		{"m":"recharts","n":"Nope"}]}`))
	want := []string{"CardNope in @/components/ui/card (has Card)", "module @/components/ui/nope", "icon NopeIcon", "chart Nope"}
	if !slices.Equal(got, want) {
		t.Fatalf("unknownNames = %q", got)
	}
}
