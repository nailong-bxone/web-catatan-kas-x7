SELECT b.title, a.author_name, b.price
FROM Books b
JOIN Authors a ON b.author_id = a.author_id
WHERE b.category_id = 1;