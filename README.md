# Chula Marketplace

A local-first campus marketplace application with a Flask/MongoDB backend and a React Native (Expo) frontend.

## Prerequisites

Make sure you have the following installed:
- **Node.js** (v18+ recommended)
- **Python** (v3.8+ recommended)
- **Ngrok** (for tunneling your local backend to your mobile device)
- **Expo CLI** (optional, you can use `npx expo`)
- **Expo Go App** (installed on your iOS or Android device for testing)

---

## 1. Setting up the Backend

The backend is built with Python, Flask, and MongoDB.

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **(Optional but recommended) Create and activate a virtual environment:**
   - **Windows:**
     ```bash
     python -m venv venv
     venv\Scripts\activate
     ```
   - **macOS/Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables:**
   - The backend uses a `.env` file for configuration. It defaults to a shared MongoDB Atlas cluster.
   - If you want to use your own database, update the `MONGO_URI` in `backend/.env`.

5. **Run the Flask application:**
   ```bash
   python app.py
   ```
   The backend will start running locally at `http://localhost:5000`.

6. **Start Ngrok:**
   In a *new terminal window*, expose the backend to the public internet so your Expo app can reach it.
   ```bash
   ngrok http 5000
   ```
   *Note the **Forwarding URL** provided by Ngrok (e.g., `https://abcdef123.ngrok-free.dev`). You will need this for the frontend.*

---

## 2. Setting up the Frontend

The frontend is a React Native app managed by Expo.

1. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure the API URL:**
   - Open `frontend/src/api/config.js`
   - Update the `API_URL` and `BASE_URL` variables to match the **Ngrok Forwarding URL** you got in the previous step.
   
   Example `src/api/config.js`:
   ```javascript
   export const BASE_URL = 'https://abcdef123.ngrok-free.dev'; // Replace with your Ngrok URL
   export const API_URL = `${BASE_URL}/api`;
   ```

4. **Run the Expo application:**
   ```bash
   npx expo start
   ```

5. **Test the App:**
   - Open the **Expo Go** app on your physical device.
   - Scan the QR code displayed in your terminal.
   - Alternatively, you can run it on a local emulator by pressing `a` (Android) or `i` (iOS) in the terminal where Expo is running.

---

## Optional: Seeding the Database

If you want to populate the marketplace with some initial mock data to test the application, you can send a POST request to the seed endpoint once the backend is running.

```bash
curl -X POST http://localhost:5000/api/seed
```
