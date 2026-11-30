package main

import (
	"cmp"
	"context"
	"embed"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"

	"github.com/swiftly-headquarters/minato/middleware"
	"github.com/swiftly-headquarters/minato/server"
	"github.com/swiftly-headquarters/minato/web"
)

//go:embed all:dist
var dist embed.FS

func main() {
	addr := flag.String("addr", ":"+cmp.Or(os.Getenv("PORT"), "8080"), "listen address")
	dev := flag.Bool("dev", false, "proxy the web app to the Vite dev server on http://localhost:5173")
	proto := flag.String("proto", "", "write the gRPC contract (.proto) to this file and exit")
	flag.Parse()

	api := newAPI()
	if *proto != "" {
		if err := os.WriteFile(*proto, []byte(api.ProtoFile()), 0o644); err != nil {
			log.Fatal(err)
		}
		return
	}

	setupDocs(*dev)
	registerMCP(api)
	server.Handle(api, "GET /healthz", web.Live())
	server.Handle(api, "/", middleware.Gzip()(webApp(*dev)))

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	log.Printf("listening on %s", *addr)
	if err := api.Run(ctx, *addr); err != nil {
		log.Fatal(err)
	}
}

func newAPI() *server.API {
	api := server.New("kumiko", "1.0.0")
	api.GRPCService = "kumiko.v1.App"
	api.Use(middleware.RequestID(middleware.RequestIDConfig{}), middleware.Logger(nil), headers)
	registerDocs(api)
	return api
}

func headers(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		h.Set("Content-Security-Policy", "frame-ancestors 'self'")
		next.ServeHTTP(w, r)
	})
}
