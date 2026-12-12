use axum::response::Json;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

#[derive(Debug, Serialize, Deserialize)]
pub struct NewsArticle {
    pub id: String,
    pub title: String,
    pub summary: String,
    pub url: String,
    pub image_url: String,
    pub source: String,
    pub topic: String,
    pub published_at: String,
}

fn extract_tag(block: &str, tag: &str) -> String {
    let open = format!("<{tag}>");
    let close = format!("</{tag}>");
    let Some(s) = block.find(&open) else { return String::new(); };
    let rest = &block[s + open.len()..];
    let Some(e) = rest.find(&close) else { return String::new(); };
    let raw = rest[..e].trim();
    raw.strip_prefix("<![CDATA[")
        .and_then(|x| x.strip_suffix("]]>"))
        .unwrap_or(raw)
        .trim()
        .to_string()
}

fn extract_thumb(block: &str) -> String {
    if let Some(pos) = block.find("media:thumbnail") {
        let slice = &block[pos..];
        if let Some(u) = slice.find("url=\"") {
            let after = &slice[u + 5..];
            if let Some(end) = after.find('"') {
                return after[..end].to_string();
            }
        }
    }
    String::new()
}

async fn fetch_bbc_rss(client: &reqwest::Client, url: &str, source: &str, topic: &str, limit: usize) -> Vec<NewsArticle> {
    let mut out = Vec::new();
    let Ok(resp) = client.get(url).send().await else { return out; };
    if !resp.status().is_success() { return out; }
    let Ok(xml) = resp.text().await else { return out; };
    for (idx, chunk) in xml.split("<item>").skip(1).take(limit).enumerate() {
        let title = extract_tag(chunk, "title");
        let link = extract_tag(chunk, "link");
        if title.is_empty() || link.is_empty() { continue; }
        let summary = extract_tag(chunk, "description");
        let pub_date = extract_tag(chunk, "pubDate");
        let image_url = extract_thumb(chunk);
        out.push(NewsArticle {
            id: format!("{topic}-{idx}-{}", title.len()),
            title,
            summary,
            url: link,
            image_url,
            source: source.to_string(),
            topic: topic.to_string(),
            published_at: pub_date,
        });
    }
    out
}

pub async fn handle_news() -> Json<Value> {
    let client = match reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(7))
        .user_agent("Mazzaroth/2.0")
        .build()
    {
        Ok(c) => c,
        Err(_) => return Json(json!({ "online": false, "articles": [] })),
    };

    let (world, tech, space_resp) = tokio::join!(
        fetch_bbc_rss(&client, "https://feeds.bbci.co.uk/news/world/rss.xml", "BBC World", "World", 6),
        fetch_bbc_rss(&client, "https://feeds.bbci.co.uk/news/technology/rss.xml", "BBC Tech", "Tech", 6),
        client.get("https://api.spaceflightnewsapi.net/v4/articles/?limit=6").send()
    );

    let mut space = Vec::new();
    if let Ok(resp) = space_resp {
        if resp.status().is_success() {
            if let Ok(body) = resp.json::<Value>().await {
                if let Some(arr) = body.get("results").and_then(|v| v.as_array()) {
                    for item in arr {
                        let title = item.get("title").and_then(|v| v.as_str()).unwrap_or("").trim();
                        let url = item.get("url").and_then(|v| v.as_str()).unwrap_or("");
                        if title.is_empty() || url.is_empty() { continue; }
                        space.push(NewsArticle {
                            id: item.get("id").map(|v| v.to_string()).unwrap_or_else(|| title.to_string()),
                            title: title.to_string(),
                            summary: item.get("summary").and_then(|v| v.as_str()).unwrap_or("").trim().to_string(),
                            url: url.to_string(),
                            image_url: item.get("image_url").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                            source: item.get("news_site").and_then(|v| v.as_str()).unwrap_or("Spaceflight").to_string(),
                            topic: "Science".to_string(),
                            published_at: item.get("published_at").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                        });
                    }
                }
            }
        }
    }

    // Interleave topics so World, Tech, and Science stories appear together
    let mut articles = Vec::new();
    let max_len = world.len().max(tech.len()).max(space.len());
    let mut w_it = world.into_iter();
    let mut t_it = tech.into_iter();
    let mut s_it = space.into_iter();
    for _ in 0..max_len {
        if let Some(a) = w_it.next() { articles.push(a); }
        if let Some(a) = t_it.next() { articles.push(a); }
        if let Some(a) = s_it.next() { articles.push(a); }
    }

    Json(json!({
        "online": !articles.is_empty(),
        "articles": articles
    }))
}
