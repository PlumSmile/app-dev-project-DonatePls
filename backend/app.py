import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
import uuid
from bson.objectid import ObjectId
import datetime

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'static/uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# MongoDB Configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb+srv://plum_db_user:MarioTime4@appdevproject.8tnh8rh.mongodb.net/?appName=AppDevProject")

try:
    # Add a timeout to prevent hanging if the database is unreachable
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    # Trigger a connection check
    client.admin.command('ping')
    db = client.get_database()
    print("Connected to MongoDB successfully!")
except Exception as e:
    print(f"Warning: Could not connect to MongoDB Atlas: {e}")
    print("Falling back to local MongoDB or temporary state...")
    try:
        client = MongoClient("mongodb://localhost:27017/", serverSelectionTimeoutMS=2000)
        client.admin.command('ping')
        db = client['chula_marketplace']
    except Exception:
        print("Warning: Local MongoDB also unavailable. Using In-Memory Storage (Data will not persist after restart).")
        # In-memory storage for testing without a database
        memory_storage = {
            'Users': [],
            'Items': [],
            'Orders': [],
            'Reviews': []
        }

        class MockCollection:
            def __init__(self, name):
                self.name = name
            def find_one(self, query):
                for item in memory_storage[self.name]:
                    if all(item.get(k) == v for k, v in query.items()):
                        return item
                return None
            def insert_one(self, doc):
                if '_id' not in doc: doc['_id'] = str(uuid.uuid4())
                memory_storage[self.name].append(doc)
                return type('obj', (object,), {'inserted_id': doc['_id']})
            def find(self, query=None):
                results = memory_storage[self.name]
                if query:
                    results = [i for i in memory_storage[self.name] if all(i.get(k) == v for k, v in query.items())]
                
                # Mock the cursor object to support .sort()
                class MockCursor(list):
                    def sort(self, *args, **kwargs):
                        return self # Just return the list itself for now
                
                return MockCursor(results)
            def delete_one(self, query):
                item = self.find_one(query)
                if item: memory_storage[self.name].remove(item)
            def delete_many(self, query):
                memory_storage[self.name] = []
            def insert_many(self, docs):
                for d in docs: self.insert_one(d)
        
        class MockDB:
            def __getitem__(self, name): return MockCollection(name)
            def get_database(self): return self
        db = MockDB()

# Collections
users_collection = db['Users']
items_collection = db['Items']
orders_collection = db['Orders']
reviews_collection = db['Reviews']

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    """Serve uploaded images statically"""
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)
@app.route('/')
def home():
    """Simple health check route"""
    return jsonify({"success": True, "message": "DonatePls Backend is running!"})

@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.json
    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400
        
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()

    if not username or not password:
        return jsonify({"success": False, "error": "Username and password are required"}), 400

    if users_collection.find_one({"username": username}):
        return jsonify({"success": False, "error": "Username already exists"}), 400

    user = {
        "username": username,
        "password": password # Simple auth, no hashing as requested
    }
    users_collection.insert_one(user)
    return jsonify({"success": True, "message": "User registered successfully"}), 201

@app.route('/api/login', methods=['POST'])
def login():
    """Login a user"""
    data = request.json
    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400
        
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()

    user = users_collection.find_one({"username": username, "password": password})
    if user:
        return jsonify({
            "success": True, 
            "message": "Login successful",
            "user": {"username": username}
        }), 200
    
    return jsonify({"success": False, "error": "Invalid username or password"}), 401

@app.route('/api/user/orders/<username>', methods=['GET'])
def get_user_orders(username):
    """Fetch orders for a specific user"""
    try:
        orders = list(orders_collection.find({"donatee_id": username}).sort('_id', -1))
        for order in orders:
            order['_id'] = str(order['_id'])
            # Assuming items are stored as a list of dictionaries in the order record or we need to reconstruct
            # In checkout, we currently append items to order_records and insert_many
            # Each record has item_title, pickup_location, etc.
            # But the frontend expects an object with an 'items' array.
            # Let's adjust checkout to store a single order record with multiple items or fetch individually.
        
        # Group by 'date' or something if we want the frontend structure to match.
        # Actually, let's keep it simple: return the list and let the frontend handle it or adjust checkout.
        return jsonify({"success": True, "orders": orders}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/items', methods=['GET'])
def get_items():
    """Fetch available items for the marketplace"""
    try:
        items = list(items_collection.find({"status": "available"}))
        # Convert ObjectId to string for JSON serialization
        for item in items:
            item['_id'] = str(item['_id'])
            # Ensure full path for frontend if using ngrok, but for now relative or just filename is ok
            # if we save filename, we need to construct URL on frontend
        return jsonify({"success": True, "items": items}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/checkout', methods=['POST'])
def checkout():
    """Process an order and delete items from the database"""
    data = request.json
    item_ids = data.get('item_ids', [])
    donatee_id = data.get('donatee_id', 'anonymous')
    pickup_location = data.get('pickup_location')
    
    if not item_ids or not pickup_location:
        return jsonify({"success": False, "error": "Missing required fields"}), 400

    try:
        items_ordered = []
        timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        for item_id in item_ids:
            # Handle both MongoDB ObjectId and Mock String IDs
            try:
                query_id = ObjectId(item_id)
            except Exception:
                query_id = item_id

            # Get item info before deleting (for order history)
            item = items_collection.find_one({"_id": query_id})
            if item:
                items_ordered.append({
                    "item_id": str(item["_id"]),
                    "title": item.get("title", "Unknown")
                })
                # Delete item from database so it disappears from marketplace
                items_collection.delete_one({"_id": query_id})

        if items_ordered:
            order_record = {
                "items": items_ordered,
                "donatee_id": donatee_id,
                "pickup_location": pickup_location,
                "date": timestamp,
                "status": "completed"
            }
            orders_collection.insert_one(order_record)
            
        return jsonify({"success": True, "message": "Checkout successful"}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/upload_review', methods=['POST'])
def upload_review():
    """Upload a review with a photo"""
    if 'photo' not in request.files:
        return jsonify({"success": False, "error": "No photo part"}), 400
        
    photo = request.files['photo']
    order_id = request.form.get('order_id', '')
    rating = request.form.get('rating', 5)
    comment = request.form.get('comment', '')

    if photo.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400

    if photo:
        filename = secure_filename(photo.filename)
        # Make filename unique
        unique_filename = f"{uuid.uuid4().hex}_{filename}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        photo.save(filepath)
        
        # Save review to DB
        review = {
            "order_id": order_id,
            "rating": rating,
            "comment": comment,
            "photo_path": unique_filename # store only filename, fetch via /uploads/<filename>
        }
        reviews_collection.insert_one(review)

        return jsonify({
            "success": True, 
            "message": "Review uploaded successfully",
            "photo_path": unique_filename
        }), 200
    
    return jsonify({"success": False, "error": "Failed to process photo"}), 500

@app.route('/api/reviews', methods=['GET'])
def get_reviews():
    """Fetch all reviews"""
    try:
        reviews = list(reviews_collection.find().sort('_id', -1))
        for review in reviews:
            review['_id'] = str(review['_id'])
        return jsonify({"success": True, "reviews": reviews}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/donate', methods=['POST'])
def donate_item():
    """Accept a donated item with optional image"""
    title = request.form.get('title', '').strip()
    description = request.form.get('description', '').strip()
    donor_id = request.form.get('donor_id', 'anonymous')

    if not title:
        return jsonify({"success": False, "error": "Title is required"}), 400

    image_path = None
    if 'image' in request.files:
        image = request.files['image']
        if image.filename != '':
            filename = secure_filename(image.filename)
            unique_filename = f"{uuid.uuid4().hex}_{filename}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            image.save(filepath)
            image_path = unique_filename

    item = {
        "title": title,
        "description": description,
        "image_path": image_path,
        "donor_id": donor_id,
        "status": "available"
    }
    result = items_collection.insert_one(item)

    return jsonify({
        "success": True,
        "message": "Item donated successfully",
        "item_id": str(result.inserted_id),
        "image_path": image_path
    }), 201

# Endpoint to populate some mock data
@app.route('/api/seed', methods=['POST'])
def seed_db():
    items_collection.delete_many({})
    mock_items = [
        {"title": "Calculus 1 Textbook", "description": "Used but good condition", "image_path": "book1.jpg", "donor_id": "user1", "status": "available"},
        {"title": "Engineering Drawing Set", "description": "Complete set with compass", "image_path": "tools.jpg", "donor_id": "user2", "status": "available"},
        {"title": "Lab Coat (Size M)", "description": "Washed, no stains", "image_path": "coat.jpg", "donor_id": "user3", "status": "available"}
    ]
    items_collection.insert_many(mock_items)
    return jsonify({"success": True, "message": "Database seeded"})

if __name__ == '__main__':
    # Run the Flask server
    app.run(host='0.0.0.0', port=5000, debug=True)
