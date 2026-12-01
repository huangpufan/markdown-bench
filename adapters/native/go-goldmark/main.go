package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/extension"
	"github.com/yuin/goldmark/renderer/html"
)

type request struct {
	ID        uint64 `json:"id"`
	Direction string `json:"direction"`
	Input     struct {
		Markdown *string `json:"markdown"`
	} `json:"input"`
}

type response struct {
	ID     uint64  `json:"id"`
	Output *string `json:"output,omitempty"`
	Error  string  `json:"error,omitempty"`
}

func transform(parser goldmark.Markdown, req request) response {
	reply := response{ID: req.ID}
	if req.Direction != "md->html" {
		reply.Error = "unsupported operation"
		return reply
	}
	if req.Input.Markdown == nil {
		reply.Error = "expected input.markdown"
		return reply
	}
	var out bytes.Buffer
	if err := parser.Convert([]byte(*req.Input.Markdown), &out); err != nil {
		reply.Error = err.Error()
	} else {
		result := out.String()
		reply.Output = &result
	}
	return reply
}

func run() error {
	mode := flag.String("mode", "", "commonmark or gfm")
	flag.Parse()
	options := []goldmark.Option{goldmark.WithRendererOptions(html.WithUnsafe())}
	switch *mode {
	case "gfm":
		options = append(options, goldmark.WithExtensions(extension.GFM))
	case "commonmark":
	default:
		return errors.New("expected --mode commonmark or --mode gfm")
	}
	parser := goldmark.New(options...)
	in := bufio.NewReader(os.Stdin)
	out := json.NewEncoder(os.Stdout)
	for {
		line, err := in.ReadBytes('\n')
		if err != nil && err != io.EOF {
			return err
		}
		if len(line) > 0 {
			var req request
			if err := json.Unmarshal(line, &req); err != nil {
				return err
			}
			if err := out.Encode(transform(parser, req)); err != nil {
				return err
			}
		}
		if err == io.EOF {
			return nil
		}
	}
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
