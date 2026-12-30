import time
import sys
import math
import statistics
from array import array
from pydub import AudioSegment
import simpleaudio as sa

AUDIO_PATH = "sudah.mp3"  # letakkan mp3 di folder yang sama

lyrics = [
    "Sudah terbiasa terjadi, tantee...",
    "Kita lewati malam panjang, menunggu pagi tiba",
    "Jalan yang sama, rindu yang sama",
    "Aku dan kamu, biasa saja...",
]

WINDOW_MS = 40
BASE_DELAY = 0.06
ENERGY_K = 10.0

def compute_rms_array(audio_seg, win_ms=40):
    """Hitung RMS energi per jendela tanpa numpy."""
    samples = array(audio_seg.array_type, audio_seg._data)
    if audio_seg.channels == 2:
        # gabungkan stereo jadi mono dengan rata-rata
        left = samples[0::2]
        right = samples[1::2]
        samples = array(audio_seg.array_type, 
                        ((l + r) // 2 for l, r in zip(left, right)))

    # normalisasi -1..1
    max_val = max(abs(s) for s in samples) or 1
    samples = [s / max_val for s in samples]

    sr = audio_seg.frame_rate
    win_samples = max(1, int(sr * win_ms / 1000))
    n_windows = math.ceil(len(samples) / win_samples)
    rms_list = []

    for i in range(n_windows):
        start = i * win_samples
        end = start + win_samples
        window = samples[start:end]
        if not window:
            rms = 0.0
        else:
            mean_sq = statistics.mean((s * s for s in window))
            rms = math.sqrt(mean_sq)
        rms_list.append(rms)

    max_rms = max(rms_list) or 1.0
    rms_list = [r / max_rms for r in rms_list]
    return rms_list, sr, win_samples

def play_audio_with_simpleaudio(audio_seg):
    raw_data = audio_seg.raw_data
    play_obj = sa.play_buffer(raw_data, audio_seg.channels,
                              audio_seg.sample_width, audio_seg.frame_rate)
    return play_obj, time.time()

def typing_animation_synced(lyrics, rms_arr, sr, win_samples, start_time):
    sys.stdout.write("\n")
    sys.stdout.flush()
    win_duration = win_samples / sr
    total_windows = len(rms_arr)

    def get_energy_at(t):
        idx = int(t / win_duration)
        idx = max(0, min(idx, total_windows - 1))
        return rms_arr[idx]

    for line in lyrics:
        sys.stdout.write("> ")
        sys.stdout.flush()
        for ch in line:
            elapsed = time.time() - start_time
            e = get_energy_at(elapsed)
            delay = BASE_DELAY / (1.0 + ENERGY_K * e)
            jitter = (0.5 - math.random()) * delay * 0.3 if hasattr(math, "random") else 0
            final_delay = max(0.005, delay + jitter)
            sys.stdout.write(ch)
            sys.stdout.flush()
            time.sleep(final_delay)
        post_e = get_energy_at(time.time() - start_time)
        post_pause = 0.25 + (0.5 * (1.0 - post_e))
        sys.stdout.write("\n")
        sys.stdout.flush()
        time.sleep(post_pause)

def main():
    print("Memuat audio...")
    audio = AudioSegment.from_file(AUDIO_PATH)
    rms_arr, sr, win_samples = compute_rms_array(audio, win_ms=WINDOW_MS)
    print(f"Audio dimuat. Durasi: {len(audio)/1000:.2f}s")
    play_obj, start_time = play_audio_with_simpleaudio(audio)
    typing_animation_synced(lyrics, rms_arr, sr, win_samples, start_time)
    play_obj.wait_done()
    print("\nSelesai.")

if __name__ == "__main__":
    main()
