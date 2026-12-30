from sqlalchemy import create_engine, Column, Integer, String, Float, Text, ForeignKey, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship

# Database connection URL
DATABASE_URL = "mysql+pymysql://username:password@localhost/ecommerce_db"

# Create the SQLAlchemy engine
engine = create_engine(DATABASE_URL, echo=True)

# Create a configured "Session" class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create a base class for declarative models
Base = declarative_base()

# Define the models (tables)
class User(Base):
    __tablename__ = "Users"
    user_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(50), nullable=False)
    email = Column(String(100), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default="CURRENT_TIMESTAMP")

class Category(Base):
    __tablename__ = "Categories"
    category_id = Column(Integer, primary_key=True, autoincrement=True)
    category_name = Column(String(100), nullable=False)

class Product(Base):
    __tablename__ = "Products"
    product_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    price = Column(Float, nullable=False)
    category_id = Column(Integer, ForeignKey("Categories.category_id"))
    stock_quantity = Column(Integer, nullable=False)
    created_at = Column(DateTime, default="CURRENT_TIMESTAMP")

class Order(Base):
    __tablename__ = "Orders"
    order_id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.user_id"))
    order_date = Column(DateTime, default="CURRENT_TIMESTAMP")
    total_amount = Column(Float, nullable=False)
    status = Column(String(50), default="Pending")

class OrderItem(Base):
    __tablename__ = "OrderItems"
    order_item_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("Orders.order_id"))
    product_id = Column(Integer, ForeignKey("Products.product_id"))
    quantity = Column(Integer, nullable=False)
    price_at_time_of_order = Column(Float, nullable=False)

class Review(Base):
    __tablename__ = "Reviews"
    review_id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.user_id"))
    product_id = Column(Integer, ForeignKey("Products.product_id"))
    rating = Column(Integer, nullable=False)
    comment = Column(Text)
    review_date = Column(DateTime, default="CURRENT_TIMESTAMP")

# Create all tables in the database
Base.metadata.create_all(bind=engine)

# Example usage: Insert a new user
def create_user(username, email, password_hash):
    db = SessionLocal()
    new_user = User(username=username, email=email, password_hash=password_hash)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    db.close()
    return new_user

# Example usage: Query all users
def get_all_users():
    db = SessionLocal()
    users = db.query(User).all()
    db.close()
    return users

# Example usage: Insert a new product
def create_product(name, description, price, category_id, stock_quantity):
    db = SessionLocal()
    new_product = Product(
        name=name,
        description=description,
        price=price,
        category_id=category_id,
        stock_quantity=stock_quantity
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    db.close()
    return new_product

# Example usage: Query all