// Every error a visitor can see, in both languages. The API answers with a code
// from here; pages turn it into text. Say what happened, then what to do.
export const ERRORS = {
  // Connection and server
  offline: { id: 'Anda sedang offline. Sambungkan internet, lalu coba lagi.', en: 'You are offline. Connect to the internet, then try again.' },
  network: { id: 'Server tidak dapat dihubungi. Periksa koneksi internet, lalu coba lagi.', en: 'Could not reach the server. Check your internet connection, then try again.' },
  server: { id: 'Ada gangguan di server kami. Coba lagi beberapa menit lagi.', en: 'Something went wrong on our server. Please try again in a few minutes.' },
  rate: { id: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.', en: 'Too many attempts. Wait a few minutes, then try again.' },
  tooLarge: { id: 'Teks terlalu panjang. Persingkat, lalu coba lagi.', en: 'The text is too long. Shorten it, then try again.' },
  invalid: { id: 'Ada isian yang belum benar. Periksa kembali, lalu coba lagi.', en: 'Something in the form is not right. Check it, then try again.' },
  auth: { id: 'Sesi Anda sudah berakhir. Silakan masuk lagi.', en: 'Your session has ended. Please sign in again.' },
  forbidden: { id: 'Akun Anda tidak punya izin untuk melakukan ini.', en: 'Your account does not have permission to do this.' },
  notFound: { id: 'Data ini tidak ditemukan. Mungkin sudah dihapus.', en: 'This item was not found. It may have been deleted.' },

  // Accounts
  badLogin: { id: 'Email atau password salah. Periksa lagi, atau pakai "Lupa password".', en: 'Wrong email or password. Check them, or use "Forgot password".' },
  notAdmin: { id: 'Akun ini bukan admin. Masuk dengan akun admin.', en: 'This is not an admin account. Sign in with an admin account.' },
  badEmail: { id: 'Alamat email belum benar. Contoh: nama@email.com', en: 'That email address is not valid. Example: name@email.com' },
  emailTaken: { id: 'Email ini sudah terdaftar. Silakan masuk, atau pakai "Lupa password".', en: 'This email is already registered. Sign in, or use "Forgot password".' },
  shortPassword: { id: 'Password harus 6 sampai 200 karakter.', en: 'The password must be 6 to 200 characters long.' },
  passwordMismatch: { id: 'Kedua password tidak sama. Ketik ulang.', en: 'The two passwords do not match. Type them again.' },
  badResetLink: { id: 'Tautan reset tidak berlaku lagi. Minta tautan baru di "Lupa password".', en: 'This reset link no longer works. Request a new one under "Forgot password".' },
  badName: { id: 'Nama tampilan harus 2 sampai 40 karakter, berisi huruf, tanpa tautan atau tanda @ / ? # %.', en: 'The display name must be 2 to 40 characters with at least one letter, without links or the signs @ / ? # %.' },
  nameTaken: { id: 'Nama tampilan ini sudah dipakai. Pilih nama lain.', en: 'This display name is taken. Choose another.' },
  nameNeeded: { id: 'Isi nama tampilan dulu. Pengelola tampil dengan nama.', en: 'Enter a display name first. Maintainers are shown by name.' },

  // Contributions
  needIndonesian: { id: 'Isi kata bahasa Indonesia atau artinya.', en: 'Enter the Indonesian word or meaning.' },
  needBalinese: { id: 'Isi sedikitnya satu bentuk bahasa Bali.', en: 'Enter at least one Balinese form.' },
  badQuizWord: { id: 'Kata kuis harus 2 sampai 60 huruf Latin, tanpa angka atau simbol.', en: 'A quiz word must be 2 to 60 Latin letters, without digits or symbols.' },
  needNote: { id: 'Tulis apa yang salah atau alasan perubahannya.', en: 'Describe what is wrong, or why it should change.' },
  ownSuggestion: { id: 'Usulan Anda sendiri harus ditinjau pengelola lain.', en: 'Another maintainer has to review your own suggestion.' },
  notWaiting: { id: 'Usulan ini sudah ditinjau, jadi tidak bisa diubah lagi. Muat ulang halaman untuk melihat hasilnya.', en: 'This suggestion has already been reviewed, so it can no longer be changed. Reload the page to see the result.' },
  keyName: { id: 'Beri nama kunci ini, misalnya "Laptop".', en: 'Name this key, for example "Laptop".' },
  tooManyKeys: { id: 'Batasnya 10 kunci. Hapus yang tidak dipakai dulu.', en: 'The limit is 10 keys. Delete one you no longer use first.' },
  slugTaken: { id: 'Slug ini sudah dipakai artikel lain. Ganti slug-nya.', en: 'Another article already uses this slug. Change it.' },
  photoKey: { id: 'Pencarian foto belum aktif: UNSPLASH_ACCESS_KEY belum diisi di server. Anda tetap bisa menempel URL gambar.', en: 'Photo search is not set up: UNSPLASH_ACCESS_KEY is missing on the server. You can still paste an image URL.' },
  photos: { id: 'Unsplash tidak merespons. Coba lagi nanti, atau tempel URL gambar.', en: 'Unsplash did not respond. Try again later, or paste an image URL.' },

  // On the device
  dictionary: { id: 'Kamus gagal dimuat. Periksa koneksi internet, lalu coba lagi.', en: 'The dictionary could not be loaded. Check your connection, then try again.' },
  content: { id: 'Data halaman ini sedang tidak dapat dimuat. Coba muat ulang beberapa menit lagi.', en: 'This page\'s content cannot be loaded right now. Try reloading in a few minutes.' },
  copy: { id: 'Peramban tidak mengizinkan penyalinan. Pilih teksnya, lalu salin manual.', en: 'The browser blocked copying. Select the text and copy it yourself.' },
  noVoice: { id: 'Perangkat ini belum punya suara bahasa Indonesia. Pasang di pengaturan perangkat, lalu coba lagi.', en: 'This device has no Indonesian voice. Install one in the device settings, then try again.' },
  cameraDenied: { id: 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan peramban, lalu coba lagi. Mode Mouse / Sentuh tetap bisa dipakai.', en: 'Camera permission was denied. Allow the camera for this site in the browser settings, then try again. Mouse / Touch mode still works.' },
  cameraMissing: { id: 'Kamera tidak ditemukan. Sambungkan kamera, atau pakai mode Mouse / Sentuh.', en: 'No camera was found. Connect one, or use Mouse / Touch mode.' },
  cameraBusy: { id: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.', en: 'Another app is using the camera. Close it, then try again.' },
  camera: { id: 'Mode gerakan tangan gagal dimulai. Periksa koneksi internet, lalu coba lagi, atau pakai mode Mouse / Sentuh.', en: 'Hand gesture mode could not start. Check your connection and try again, or use Mouse / Touch mode.' },
  notImage: { id: 'Berkas ini bukan gambar. Pilih foto JPG, PNG, atau WebP.', en: 'That file is not an image. Choose a JPG, PNG or WebP photo.' },
  badImage: { id: 'Gambar ini tidak dapat dibuka. Coba foto lain berformat JPG atau PNG.', en: 'This image could not be opened. Try another JPG or PNG photo.' },
  ocr: { id: 'Aksara gagal dibaca. Periksa koneksi internet, lalu coba lagi dengan foto yang terang dan lurus.', en: 'The script could not be read. Check your connection, then try again with a bright, straight photo.' },
}

const STATUS = { 400: 'invalid', 401: 'auth', 403: 'forbidden', 404: 'notFound', 409: 'invalid', 413: 'tooLarge', 422: 'invalid', 429: 'rate' }

export const errorText = (code, locale) => (ERRORS[code] || ERRORS.server)[locale === 'en' ? 'en' : 'id']

// Server: the JSON body of a failed request.
export const apiError = (code) => ({ error: ERRORS[code].id, code })

// Browser: why a request failed. Pass null when fetch itself threw.
export async function responseError(res, locale) {
  if (!res) return errorText(navigator.onLine === false ? 'offline' : 'network', locale)
  const code = (await res.json().catch(() => null))?.code
  return errorText(ERRORS[code] ? code : STATUS[res.status], locale)
}

// getUserMedia and MediaPipe failures.
export function cameraError(err) {
  return {
    NotAllowedError: 'cameraDenied', SecurityError: 'cameraDenied', NotFoundError: 'cameraMissing',
    OverconstrainedError: 'cameraMissing', NotReadableError: 'cameraBusy',
  }[err?.name] || 'camera'
}
