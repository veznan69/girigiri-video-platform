/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        giri: {
          pink: '#FB7299',
          deep: '#E85B82',
          blue: '#00AEEC',
          dark: '#18191C',
          gray: '#61666D',
          light: '#F6F7F8',
          border: '#E3E5E7'
        }
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.06)',
        float: '0 12px 32px rgba(251,114,153,0.28)'
      },
      borderRadius: { card: '14px' },
      fontFamily: { sans: ['PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
}
