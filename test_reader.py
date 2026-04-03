from flask import Flask, request
from datetime import datetime

app = Flask(__name__)

@app.route("/rfid/read/", methods=["POST", "GET"])
def receive():
    when = datetime.now().isoformat()
    if request.method == "GET":
        return "OK\n"

    data = request.get_json(silent=True)
    print("\n========== NEW MESSAGE ==========")
    print(when)
    print("Raw JSON:", data)
    print("=================================\n")
    return "OK\n"

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000)
