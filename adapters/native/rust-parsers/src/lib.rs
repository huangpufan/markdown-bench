use serde::Deserialize;
use serde_json::json;
use std::io::{self, BufRead, Write};

pub fn gfm_mode() -> io::Result<bool> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [flag, mode] if flag == "--mode" && mode == "gfm" => Ok(true),
        [flag, mode] if flag == "--mode" && mode == "commonmark" => Ok(false),
        _ => Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "expected --mode commonmark or --mode gfm",
        )),
    }
}

#[derive(Deserialize)]
struct Request {
    id: u64,
    direction: String,
    input: Input,
}

#[derive(Deserialize)]
struct Input {
    markdown: Option<String>,
}

pub fn serve(render: impl Fn(&str) -> String) -> io::Result<()> {
    let mut stdout = io::stdout().lock();
    for line in io::stdin().lock().lines() {
        let request: Request = serde_json::from_str(&line?)?;
        let reply = match (request.direction.as_str(), request.input.markdown) {
            ("md->html", Some(markdown)) => json!({"id": request.id, "output": render(&markdown)}),
            ("md->html", None) => json!({"id": request.id, "error": "expected input.markdown"}),
            _ => json!({"id": request.id, "error": "unsupported operation"}),
        };
        serde_json::to_writer(&mut stdout, &reply)?;
        stdout.write_all(b"\n")?;
        stdout.flush()?;
    }
    Ok(())
}
