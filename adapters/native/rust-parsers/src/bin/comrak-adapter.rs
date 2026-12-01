use comrak::{markdown_to_html, Options};
use markdown_bench_parsers::{gfm_mode, serve};
use std::io;

fn main() -> io::Result<()> {
    let mut options = Options::default();
    options.render.r#unsafe = true;
    if gfm_mode()? {
        let extensions = &mut options.extension;
        extensions.table = true;
        extensions.strikethrough = true;
        extensions.autolink = true;
        extensions.tasklist = true;
        // The benchmark targets GFM 0.29, which specifies this legacy extension.
        #[allow(deprecated)]
        {
            extensions.tagfilter = true;
        }
        extensions.footnotes = true;
        extensions.math_dollars = true;
    }
    serve(|markdown| markdown_to_html(markdown, &options))
}
