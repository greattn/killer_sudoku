import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Đường dẫn tương đối để chạy được ở cả localhost lẫn GitHub Pages (/killer_sudoku/).
  base: './',
  plugins: [react()],
})
