
export default function decorate(block) {
    // Get the block's direct child elements
    const rows = [...block.children];

    // First row: Icon
    const iconContainer = rows[0];

    // Second row: Text and CTA
    const contentContainer = rows[1];

    // Add CSS classes for styling
    block.classList.add('article-cta-card-wrapper');

    if (iconContainer) {
        iconContainer.classList.add('article-cta-card-icon');

        const icon = iconContainer.querySelector('img');

        if (icon) {
            icon.classList.add('article-cta-card-image');
            icon.loading = 'lazy';
        }
    }

    if (contentContainer) {
        contentContainer.classList.add('article-cta-card-content');

        // Header paragraph
        const textField = [...contentContainer.children].find(
            (child) => child.textContent.trim() && !child.querySelector('a'),
        );

        if (textField) {
            let paragraph = textField.querySelector('p');

            if (!paragraph) {
                paragraph = document.createElement('p');
                paragraph.textContent = textField.textContent.trim();
                textField.replaceChildren(paragraph);
            }

            paragraph.classList.add('article-cta-card-text');
        }

        // CTA button
        const button = contentContainer.querySelector('a');

        if (button) {
            button.classList.add('article-cta-card-button');

            // Preserve the author-entered link URL
            button.setAttribute('target', '_self');
        }
    }
}
