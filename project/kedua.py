from awal import Flask, render_template
import sqlite3

app = Flask(__name__)

def get_data_from_db():
    conn = sqlite3.connect('database.db')
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users")
    rows = cursor.fetchall()
    conn.close()
    return rows

@app.route('/')
def index():
    data = get_data_from_db()
    return render_template('index.html', data=data)

if __name__ == '__main__':
    app.run(debug=True)
