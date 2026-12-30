import pygame
import time
import random

# Inisialisasi pygame
pygame.init()

# Warna
putih = (255, 255, 255)
hitam = (0, 0, 0)
merah = (213, 50, 80)
hijau = (0, 255, 0)
biru = (50, 153, 213)

# Ukuran layar
lebar_layar = 600
tinggi_layar = 400

# Ukuran blok snake dan kecepatan
ukuran_block = 10
kecepatan_snake = 15

# Membuat layar
layar = pygame.display.set_mode((lebar_layar, tinggi_layar))
pygame.display.set_caption('Game Snake')

# Mengatur font
font_style = pygame.font.SysFont("bahnschrift", 25)
font_score = pygame.font.SysFont("comicsansms", 35)

# Fungsi untuk menampilkan skor
def tampilkan_skor(skor):
    nilai = font_score.render("Skor: " + str(skor), True, hitam)
    layar.blit(nilai, [0, 0])

# Fungsi untuk menampilkan pesan
def pesan(msg, warna):
    mes = font_style.render(msg, True, warna)
    layar.blit(mes, [lebar_layar / 6, tinggi_layar / 3])

# Fungsi utama untuk game
def gameLoop():
    game_over = False
    game_close = False

    # Posisi awal snake
    x1 = lebar_layar / 2
    y1 = tinggi_layar / 2

    x1_perubahan = 0
    y1_perubahan = 0

    # Posisi awal makanan
    makananx = round(random.randrange(0, lebar_layar - ukuran_block) / 10.0) * 10.0
    makanany = round(random.randrange(0, tinggi_layar - ukuran_block) / 10.0) * 10.0

    # Daftar snake
    snake_List = []
    panjang_snake = 1

    while not game_over:

        while game_close:
            layar.fill(biru)
            pesan("Game Over! Tekan Q untuk Keluar atau C untuk Main Lagi", merah)
            tampilkan_skor(panjang_snake - 1)
            pygame.display.update()

            for event in pygame.event.get():
                if event.type == pygame.KEYDOWN:
                    if event.key == pygame.K_q:
                        game_over = True
                        game_close = False
                    if event.key == pygame.K_c:
                        gameLoop()

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                game_over = True
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_LEFT:
                    x1_perubahan = -ukuran_block
                    y1_perubahan = 0
                elif event.key == pygame.K_RIGHT:
                    x1_perubahan = ukuran_block
                    y1_perubahan = 0
                elif event.key == pygame.K_UP:
                    y1_perubahan = -ukuran_block
                    x1_perubahan = 0
                elif event.key == pygame.K_DOWN:
                    y1_perubahan = ukuran_block
                    x1_perubahan = 0

        if x1 >= lebar_layar or x1 < 0 or y1 >= tinggi_layar or y1 < 0:
            game_close = True
        x1 += x1_perubahan
        y1 += y1_perubahan
        layar.fill(biru)
        pygame.draw.rect(layar, hijau, [makananx, makanany, ukuran_block, ukuran_block])
        snake_Head = []
        snake_Head.append(x1)
        snake_Head.append(y1)
        snake_List.append(snake_Head)
        if len(snake_List) > panjang_snake:
            del snake_List[0]

        for x in snake_List[:-1]:
            if x == snake_Head:
                game_close = True

        for block in snake_List:
            pygame.draw.rect(layar, hitam, [block[0], block[1], ukuran_block, ukuran_block])

        tampilkan_skor(panjang_snake - 1)

        pygame.display.update()

        if x1 == makananx and y1 == makanany:
            makananx = round(random.randrange(0, lebar_layar - ukuran_block) / 10.0) * 10.0
            makanany = round(random.randrange(0, tinggi_layar - ukuran_block) / 10.0) * 10.0
            panjang_snake += 1

        pygame.time.Clock().tick(kecepatan_snake)

    pygame.quit()
    quit()

gameLoop()
