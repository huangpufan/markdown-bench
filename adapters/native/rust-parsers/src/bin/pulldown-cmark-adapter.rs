use markdown_bench_parsers::{gfm_mode, serve};
use pulldown_cmark::{html, Options, Parser};
use std::io;

fn main() -> io::Result<()> {
    let options = if gfm_mode()? {
        Options::ENABLE_TABLES
            | Options::ENABLE_FOOTNOTES
            | Options::ENABLE_STRIKETHROUGH
            | Options::ENABLE_TASKLISTS
            | Options::ENABLE_MATH
            | Options::ENABLE_WIKILINKS
    } else {
        Options::empty()
    };
    serve(|markdown| {
        let mut output = String::new();
        html::push_html(&mut output, Parser::new_ext(markdown, options));
        output
    })
}
