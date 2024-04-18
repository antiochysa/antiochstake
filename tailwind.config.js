const defaultTheme = require('tailwindcss/defaultTheme')


/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./_includes/**/*.{njk,js}", "./pages/**/*.njk"],
    plugins: [require("daisyui")],
    theme: {
      extend: {
        fontFamily: {
            sans: ['Inter', ...defaultTheme.fontFamily.sans],
        }
      },
    },
    daisyui: {
      themes: [
        {
          light: {
            ...require("daisyui/src/theming/themes")["light"],
            primary: "#007da5",
            "base-200": "#FAFAFA"
          },
        },
      ],
    },
  };