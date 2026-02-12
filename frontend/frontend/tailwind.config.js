/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        med: {
          50: "#eefcf7",
          100: "#d6f8ea",
          500: "#20b486",
          700: "#16765a"
        },
        admin: {
          100: "#e6ebff",
          500: "#4459d6",
          700: "#2f3da3"
        }
      },
      boxShadow: {
        panel: "0 12px 30px rgba(15, 23, 42, 0.09)"
      }
    }
  },
  plugins: []
};
