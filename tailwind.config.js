/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/**/*.{html,ts}",
    ],
    theme: {
        extend: {
            colors: {
                gray: {
                    800: '#111111', // Very dark gray for cards
                    900: '#000000', // True black for background
                }
            }
        },
    },
    plugins: [],
    darkMode: 'class', // Requesting dark mode
}
