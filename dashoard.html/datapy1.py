# Insert sample data
def populate_sample_data():
    # Create a sample dataframe
    sample_data = pd.DataFrame({
        'id': [1, 2, 3, 4, 5],
        'name': ['John', 'Mary', 'Jane', 'Bob', 'Alice'],
        'age': [25, 31, 42, 28, 35],
        'city': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Seatt']
    })
    return sample_data
    # Add a sample category
    category = Category(category_name="Electronics")
    db.add(category)
    db.commit()

    # Add a sample user
    user = User(username="john_doe", email="john@example.com", password_hash="hashed_password")
    db.add(user)
    db.commit()

    # Add a sample product
    product = Product(
        name="Smartphone",
        description="A high-end smartphone",
        price=699.99,
        category_id=1,  # Electronics category
        stock_quantity=100
    )
    db.add(product)
    db.commit()

    # Add a sample order
    order = Order(
        user_id=1,  # john_doe
        total_amount=699.99,
        status="Pending"
    )
    db.add(order)
    db.commit()

    # Add a sample order item
    order_item = OrderItem(
        order_id=1,  # First order
        product_id=1,  # Smartphone
        quantity=1,
        price_at_time_of_order=699.99
    )
    db.add(order_item)
    db.commit()

    # Add a sample review
    review = Review(
        product_id=1,  # Smartphone
        user_id=1,  # john_doe
        product_id=1,  # Smartphone
        rating=5,
        comment="Great phone!"
     )
    
    db.add(review)
    db.commit()

    db.close()

# Call the function to populate sample data
populate_sample_data()