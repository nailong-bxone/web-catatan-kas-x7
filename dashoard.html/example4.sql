SELECT o.order_id, o.order_date, o.total_amount, o.status
FROM Orders o
WHERE o.user_id = 1;