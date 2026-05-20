# ✂ Snip — URL Shortener

A professional URL shortener built with **Flask** (Python) + **SQLite** + a polished HTML/CSS/JS frontend.

---

## 📁 Project Structure

```
url-shortener/
├── app.py              # Flask backend
├── requirements.txt    # Python dependencies
├── urls.db             # SQLite database (auto-created on first run)
├── templates/
│   └── index.html      # Frontend HTML
└── static/
    ├── style.css       # External stylesheet
    └── app.js          # Frontend JavaScript
```

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Run the server

```bash
python app.py
```

### 3. Open in browser

```
http://localhost:5000
```

---

## 🔌 API Endpoints

| Method | Route              | Description                        |
|--------|--------------------|------------------------------------|
| GET    | `/`                | Serve the frontend                 |
| POST   | `/api/shorten`     | Shorten a URL                      |
| GET    | `/api/stats`       | List last 20 shortened URLs        |
| GET    | `/api/stats/<code>`| Stats for a single short code      |
| GET    | `/<code>`          | Redirect to original URL           |

### POST `/api/shorten`

**Request body:**
```json
{ "url": "https://your-long-url.com/path?query=1" }
```

**Response:**
```json
{
  "short_url": "http://localhost:5000/aB3xYz",
  "code": "aB3xYz"
}
```

---

## ✨ Features

- 6-character random alphanumeric short codes
- Duplicate detection (same long URL → same short code)
- Click tracking per short URL
- History view of last 20 links
- Copy-to-clipboard
- Mobile responsive
- Dark editorial design with grain overlay

---

## 🗄 Database Schema

```sql
CREATE TABLE urls (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  code       TEXT    NOT NULL UNIQUE,
  long_url   TEXT    NOT NULL,
  clicks     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL
);
```

---

## 🌐 Deploy to Production

For production, use **Gunicorn**:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

Or deploy to **Render**, **Railway**, or **Fly.io** — just point to `app.py`.
