const componentsDir = `./_includes/components/`;

module.exports = (eleventyConfig) => {
    eleventyConfig.addPassthroughCopy("public");

    let addShortcode = (name) => eleventyConfig.addShortcode(name, require(componentsDir + name.toLowerCase() + '.js'))
	addShortcode('Header')

    return {
        dir: {
            input: "pages",
            includes: "../_includes",
            output: "_site"
        }
    }
};