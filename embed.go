package uiembed

import (
	"embed"
	"io/fs"
)

//go:embed ui/dist/*
var embeddedUI embed.FS

// GetUIFS returns the embedded frontend distribution filesystem.
func GetUIFS() (fs.FS, error) {
	return fs.Sub(embeddedUI, "ui/dist")
}
