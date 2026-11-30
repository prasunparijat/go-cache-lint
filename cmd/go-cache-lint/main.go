package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"

	uiembed "github.com/prasunparijat/go-cache-lint"
	"github.com/prasunparijat/go-cache-lint/pkg/analyzer"
	"github.com/prasunparijat/go-cache-lint/pkg/codegen"
	"github.com/prasunparijat/go-cache-lint/pkg/graph"
	"github.com/spf13/cobra"
	"golang.org/x/tools/go/analysis/singlechecker"
)

func main() {
	root := &cobra.Command{
		Use:   "go-cache-lint",
		Short: "Declarative cache annotations, static analyzer, codegen, and visual flow explorer for Go",
	}

	root.AddCommand(newLintCmd())
	root.AddCommand(newGraphCmd())
	root.AddCommand(newServeCmd())
	root.AddCommand(newGenerateCmd())

	if err := root.Execute(); err != nil {
		os.Exit(1)
	}
}

func newLintCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "lint [packages...]",
		Short: "Run static analysis on Go packages (compatible with go vet -vettool)",
		Run: func(cmd *cobra.Command, args []string) {
			// Delegate to singlechecker for standard go/analysis CLI & go vet compatibility.
			os.Args = append([]string{os.Args[0]}, args...)
			singlechecker.Main(analyzer.Analyzer)
		},
	}
}

func newGraphCmd() *cobra.Command {
	var outFile string
	cmd := &cobra.Command{
		Use:   "graph [packages...]",
		Short: "Export cache-graph.json for the analyzed packages",
		Args:  cobra.MinimumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			g, err := graph.BuildGraph(args...)
			if err != nil {
				return err
			}
			data, err := json.MarshalIndent(g, "", "  ")
			if err != nil {
				return err
			}
			if outFile == "" || outFile == "-" {
				fmt.Println(string(data))
				return nil
			}
			return os.WriteFile(outFile, data, 0644)
		},
	}
	cmd.Flags().StringVarP(&outFile, "out", "o", "cache-graph.json", "Output JSON file path")
	return cmd
}

func newServeCmd() *cobra.Command {
	var addr string
	cmd := &cobra.Command{
		Use:   "serve [packages...]",
		Short: "Launch the interactive Swagger-style Canvas & 3D Topology UI",
		Args:  cobra.MinimumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			g, err := graph.BuildGraph(args...)
			if err != nil {
				return err
			}
			graphJSON, err := json.Marshal(g)
			if err != nil {
				return err
			}

			uiFS, err := uiembed.GetUIFS()
			if err != nil {
				return fmt.Errorf("embedded UI not found (run npm run build in ui/): %w", err)
			}

			mux := http.NewServeMux()
			mux.HandleFunc("/api/graph", func(w http.ResponseWriter, r *http.Request) {
				w.Header().Set("Content-Type", "application/json")
				w.Header().Set("Access-Control-Allow-Origin", "*")
				_, _ = w.Write(graphJSON)
			})
			mux.Handle("/", http.FileServer(http.FS(uiFS)))

			fmt.Printf("go-cache-lint UI serving on http://localhost%s\n", addr)
			return http.ListenAndServe(addr, mux)
		},
	}
	cmd.Flags().StringVar(&addr, "addr", ":8080", "HTTP listen address")
	return cmd
}

func newGenerateCmd() *cobra.Command {
	var pkgName, outFile string
	cmd := &cobra.Command{
		Use:   "generate [packages...]",
		Short: "Generate zero-reflection cache key builders for annotated functions",
		Args:  cobra.MinimumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			code, err := codegen.GenerateFile(pkgName, args...)
			if err != nil {
				return err
			}
			return os.WriteFile(outFile, code, 0644)
		},
	}
	cmd.Flags().StringVar(&pkgName, "pkg", "cachegen", "Target Go package name")
	cmd.Flags().StringVarP(&outFile, "out", "o", "cache_gen.go", "Output Go file")
	return cmd
}
