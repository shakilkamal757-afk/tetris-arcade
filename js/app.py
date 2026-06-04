import os
import sqlite3
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

# Initialize Flask app
# We configure it to serve static files from the current directory,
# allowing Flask to serve the frontend directly in production.
app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)  # Enable Cross-Origin Resource Sharing for local testing

DATABASE = 'scores.db'

def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row  # Returns dict-like rows
    return conn

def init_db():
    """Initializes the SQLite database schema and populates mock data if empty."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS highscores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            score INTEGER NOT NULL,
            date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Insert mock records if table is empty
    cursor.execute('SELECT COUNT(*) FROM highscores')
    if cursor.fetchone()[0] == 0:
        mock_scores = [
            ('NEON', 5000),
            ('RETRO', 3000),
            ('CYBER', 1000)
        ]
        cursor.executemany('INSERT INTO highscores (name, score) VALUES (?, ?)', mock_scores)
        conn.commit()
        
    conn.close()

# ----------------- STATIC ROUTING -----------------

@app.route('/')
def serve_index():
    """Serves the main frontend page."""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serves styles and js assets from subfolders."""
    return send_from_directory('.', path)

# ----------------- API ENDPOINTS -----------------

@app.route('/api/scores', methods=['GET'])
def get_scores():
    """Fetches the top 5 high scores ordered from highest to lowest."""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT name, score FROM highscores ORDER BY score DESC, date ASC LIMIT 5')
        rows = cursor.fetchall()
        conn.close()
        
        scores = [{'name': row['name'], 'score': row['score']} for row in rows]
        return jsonify(scores), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/scores', methods=['POST'])
def add_score():
    """Adds a new high score entry and returns the updated leaderboard."""
    data = request.get_json()
    if not data or 'name' not in data or 'score' not in data:
        return jsonify({'error': 'Invalid request payload. Must include name and score.'}), 400
        
    name = data['name'].strip().upper()[:8]  # Clean name input
    score = int(data['score'])
    
    if not name:
        name = "ANON"
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('INSERT INTO highscores (name, score) VALUES (?, ?)', (name, score))
        conn.commit()
        conn.close()
        
        # Return updated list immediately
        return get_scores()
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Initialize DB before server startup
    init_db()
    
    # Run server
    # host='0.0.0.0' binds to all network interfaces, allowing container access
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
