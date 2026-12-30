import pygame
import random
import sys

# Inisialisasi Pygame
pygame.init()

# Konstanta
LEBAR = 400
TINGGI = 600
FPS = 60
GRAVITASI = 0.5
KEKUATAN_LONCAT = -10
KEBUTUHAN_PIPA = 1500  # Waktu dalam milidetik untuk munculnya pipa baru

# Warna
PUTIH = (255, 255, 255)
HITAM = (0, 0, 0)

# Layar
layar = pygame.display.set_mode((LEBAR, TINGGI))
pygame.display.set_caption("Flappy Bird")
clock = pygame.time.Clock()

# Load gambar
background = pygame.image.load("background.png").convert()
bird_img = pygame.image.load("bird.png").convert_alpha()
pipe_img = pygame.image.load("pipe.png").convert_alpha()

# Skala gambar
bird_img = pygame.transform.scale(bird_img, (40, 40))
pipe_img = pygame.transform.scale(pipe_img, (60, 400))

# Kelas Burung
class Bird:
    def __init__(self):
        self.x = 50
        self.y = TINGGI // 2
        self.kecepatan = 0
        self.gambar = bird_img

    def loncat(self):
        self.kecepatan = KEKUATAN_LONCAT

    def update(self):
        self.kecepatan += GRAVITASI
        self.y += self.kecepatan

    def draw(self):
        layar.blit(self.gambar, (self.x, self.y))

# Kelas Pipa
class Pipe:
    def __init__(self, x):
        self.x = x
        self.tinggi = random.randint(150, 400)
        self.gap = 150  # Jarak antara pipa atas dan bawah
        self.lewat = False

    def update(self):
        self.x -= 3  # Pipa bergerak ke kiri

    def draw(self):
        # Pipa atas
        layar.blit(pipe_img, (self.x, self.tinggi - pipe_img.get_height()))
        # Pipa bawah
        layar.blit(pipe_img, (self.x, self.tinggi + self.gap))

    def collide(self, bird):
        # Cek tabrakan dengan pipa atas
        if bird.x + bird_img.get_width() > self.x and bird.x < self.x + pipe_img.get_width():
            if bird.y < self.tinggi or bird.y + bird_img.get_height() > self.tinggi + self.gap:
                return True
        return False

# Fungsi Utama
def main():
    bird = Bird()
    pipes = []
    skor = 0
    waktu_pipa = pygame.time.get_ticks()

    running = True
    while running:
        clock.tick(FPS)

        # Event handling
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_SPACE:
                    bird.loncat()

        # Update
        bird.update()

        # Tambah pipa baru
        waktu_sekarang = pygame.time.get_ticks()
        if waktu_sekarang - waktu_pipa > KEBUTUHAN_PIPA:
            pipes.append(Pipe(LEBAR))
            waktu_pipa = waktu_sekarang

        # Update dan hapus pipa yang sudah lewat
        for pipe in pipes:
            pipe.update()
            if pipe.x + pipe_img.get_width() < 0:
                pipes.remove(pipe)
            if pipe.collide(b):