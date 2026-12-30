document.getElementById('contact-form').addEventListener('submit', function(event) {
    event.preventDefault(); // Mencegah pengiriman form yang default

    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const message = document.getElementById('message').value;

    // Memastikan semua field diisi
    if (name && email && message) {
        document.getElementById('response').textContent = `Terima kasih, ${name}! Pesan Anda telah terkirim.`;
        document.getElementById('contact-form').reset(); // Mengosongkan form
    } else {
        document.getElementById('response').textContent = 'Harap isi semua field sebelum mengirim pesan.';
    }
});
