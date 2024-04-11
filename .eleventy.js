const componentsDir = `./_includes/components/`;
const lucideIcons = require("@grimlink/eleventy-plugin-lucide-icons");


module.exports = (eleventyConfig) => {
    eleventyConfig.addPassthroughCopy("public/images");
    eleventyConfig.setUseGitIgnore(false)
    eleventyConfig.addWatchTarget('./_site/public/css/output.css')

    eleventyConfig.addPlugin(lucideIcons);

    let addShortcode = (name) => eleventyConfig.addShortcode(name, require(componentsDir + name.toLowerCase() + '.js'))


    return {
        dir: {
            input: "pages",
            includes: "../_includes",
            output: "_site"
        }
    }
};