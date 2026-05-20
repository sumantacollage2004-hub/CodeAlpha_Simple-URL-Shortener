from flask import Flask, request, jsonify, redirect, send_from_directory
import sqlite3
import string
import random
import os
import re
from datetime import datetime

app = Flask(__name__, static_folder='static', template_folder='templates')
DB_PATH = 'urls.db'

# ── Database setup ──────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS urls (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                code      TEXT    NOT NULL UNIQUE,
                long_url  TEXT    NOT NULL,
                clicks    INTEGER NOT NULL DEFAULT 0,
                created_at TEXT   NOT NULL
            )
        ''')
        conn.commit()

# ── Helpers ──────────────────────────────────────────────────────────────────

CHARS = string.ascii_letters + string.digits

def gen_code(length=6):
    return ''.join(random.choices(CHARS, k=length))

def is_valid_url(url):
    pattern = re.compile(
        r'^(https?://)'
        r'([a-zA-Z0-9\-\.]+)'
        r'(\.[a-zA-Z]{2,})'
        r'(/[^\s]*)?$'
    )
    return bool(pattern.match(url))

# ── Frontend ─────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory('templates', 'index.html')

@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

# ── API ───────────────────────────────────────────────────────────────────────

@app.route('/api/shorten', methods=['POST'])
def shorten():
    data = request.get_json(silent=True) or {}
    long_url = (data.get('url') or '').strip()

    if not long_url:
        return jsonify({'error': 'URL is required.'}), 400

    if not long_url.startswith(('http://', 'https://')):
        long_url = 'https://' + long_url

    if not is_valid_url(long_url):
        return jsonify({'error': 'Invalid URL format.'}), 400

    with get_db() as conn:
        # Return existing short code if URL was already shortened
        row = conn.execute(
            'SELECT code FROM urls WHERE long_url = ?', (long_url,)
        ).fetchone()
        if row:
            code = row['code']
        else:
            # Generate a unique code
            for _ in range(10):
                code = gen_code()
                exists = conn.execute(
                    'SELECT 1 FROM urls WHERE code = ?', (code,)
                ).fetchone()
                if not exists:
                    break
            else:
                return jsonify({'error': 'Could not generate unique code.'}), 500

            conn.execute(
                'INSERT INTO urls (code, long_url, created_at) VALUES (?, ?, ?)',
                (code, long_url, datetime.utcnow().isoformat())
            )
            conn.commit()

    host = request.host_url.rstrip('/')
    return jsonify({'short_url': f'{host}/{code}', 'code': code}), 201


@app.route('/api/stats', methods=['GET'])
def stats():
    with get_db() as conn:
        rows = conn.execute(
            'SELECT code, long_url, clicks, created_at FROM urls ORDER BY id DESC LIMIT 20'
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route('/api/stats/<code>', methods=['GET'])
def single_stat(code):
    with get_db() as conn:
        row = conn.execute(
            'SELECT code, long_url, clicks, created_at FROM urls WHERE code = ?', (code,)
        ).fetchone()
    if not row:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(dict(row))


# ── Redirect ──────────────────────────────────────────────────────────────────

@app.route('/<code>')
def redirect_url(code):
    with get_db() as conn:
        row = conn.execute(
            'SELECT long_url FROM urls WHERE code = ?', (code,)
        ).fetchone()
        if not row:
            return send_from_directory('templates', 'index.html')
        conn.execute('UPDATE urls SET clicks = clicks + 1 WHERE code = ?', (code,))
        conn.commit()
    return redirect(row['long_url'], code=302)


# ── Entry ─────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)
