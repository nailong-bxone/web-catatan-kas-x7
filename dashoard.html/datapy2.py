def get_all_products():
    return db.session.query(Product).all()
# get_all_products()
