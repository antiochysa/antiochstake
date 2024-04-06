const componentsDir = `./_includes/components/`;

let Header = require(componentsDir + "header.js")

module.exports = (eleventyConfig) => {
	eleventyConfig.addShortcode('Header', Header)

    return {
        dir: {
            input: "pages",
            includes: "../_includes",
            output: "_site"
        }
    }
};