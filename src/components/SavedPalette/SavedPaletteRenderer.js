const SavedPaletteRenderer = {
    createPaletteItem(palette, callbacks = {}, options = {}) {
        const {
            editable = false,
            showDate = false,
            maxSwatches = 5,
            variant = 'full'
        } = options;

        const item = document.createElement('div');
        item.className = `saved-palette-renderer-item variant-${variant}`;
        item.id = `palette-${palette.id}`;
        item.setAttribute('data-palette-id', palette.id);

        const header = document.createElement('div');
        header.className = 'saved-palette-renderer-header';

        if (editable) {
            const nameContainer = this.createEditableName(palette, callbacks);
            header.appendChild(nameContainer);
        } else {
            const name = document.createElement('h3');
            name.className = 'saved-palette-renderer-name';
            name.textContent = palette.name || 'Untitled Palette';
            name.title = palette.name || 'Untitled Palette';
            header.appendChild(name);
        }

        if (showDate && palette.timestamp) {
            const date = document.createElement('span');
            date.className = 'saved-palette-renderer-date';
            date.textContent = new Date(palette.timestamp).toLocaleDateString();
            header.appendChild(date);
        }

        item.appendChild(header);

        const previewContainer = document.createElement('div');
        previewContainer.className = 'saved-palette-renderer-preview';
        this.createColorPreview(previewContainer, palette.colors, maxSwatches, callbacks);
        item.appendChild(previewContainer);

        const footer = document.createElement('div');
        footer.className = 'saved-palette-renderer-footer';
        this.createActionButtons(footer, palette, callbacks, variant);
        item.appendChild(footer);

        return item;
    },

    createColorPreview(container, colors, maxSwatches = 5, callbacks = {}) {
        container.style.display = 'flex';
        container.style.gap = '8px';
        container.style.flexWrap = 'wrap';
        container.style.marginTop = '8px';

        if (!colors || colors.length === 0) {
            const empty = document.createElement('span');
            empty.className = 'saved-palette-renderer-empty';
            empty.textContent = 'No colors';
            empty.style.cssText = 'color: var(--text-muted); font-size: 12px;';
            container.appendChild(empty);
            return;
        }

        const displayColors = colors.slice(0, maxSwatches);
        const totalColors = colors.length;

        for (const color of displayColors) {
            const swatch = document.createElement('div');
            swatch.className = 'saved-palette-renderer-swatch';
            swatch.style.cssText = `
                width: 40px;
                height: 40px;
                border-radius: 6px;
                background-color: ${color};
                border: 1px solid var(--border-color);
                cursor: pointer;
                transition: transform 0.15s ease, border-color 0.15s ease;
                flex-shrink: 0;
            `;
            swatch.title = color;

            swatch.addEventListener('mouseenter', () => {
                swatch.style.transform = 'scale(1.08)';
                swatch.style.borderColor = 'var(--accent-primary)';
            });

            swatch.addEventListener('mouseleave', () => {
                swatch.style.transform = 'scale(1)';
                swatch.style.borderColor = 'var(--border-color)';
            });

            swatch.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (callbacks.onCopy) {
                    callbacks.onCopy(color);
                } else {
                    try {
                        if (typeof ClipboardService !== 'undefined') {
                            await ClipboardService.copyToClipboard(color, { feedback: true });
                        } else {
                            await navigator.clipboard.writeText(color);
                            if (typeof Toast !== 'undefined') {
                                Toast.success(`${color.toUpperCase()} copied!`, 1000);
                            }
                        }
                    } catch (error) {
                        console.error('Copy failed:', error);
                    }
                }
            });

            container.appendChild(swatch);
        }

        if (totalColors > maxSwatches) {
            const moreIndicator = document.createElement('div');
            moreIndicator.className = 'saved-palette-renderer-more';
            moreIndicator.style.cssText = `
                width: 40px;
                height: 40px;
                border-radius: 6px;
                background: var(--bg-tertiary);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: bold;
                color: var(--text-secondary);
                border: 1px solid var(--border-color);
                flex-shrink: 0;
            `;
            moreIndicator.textContent = `+${totalColors - maxSwatches}`;
            container.appendChild(moreIndicator);
        }
    },

    createActionButtons(container, palette, callbacks = {}, variant = 'full') {
        container.style.display = 'flex';
        container.style.gap = '8px';
        container.style.marginTop = '8px';
        container.style.flexWrap = 'wrap';

        if (variant === 'compact') {
            const useBtn = this.createButton('Use', 'btn-secondary', () => {
                if (callbacks.onUse) callbacks.onUse(palette);
            });
            container.appendChild(useBtn);
            return;
        }

        const useBtn = this.createButton('Use', 'btn-secondary', () => {
            if (callbacks.onUse) callbacks.onUse(palette);
        });
        container.appendChild(useBtn);

        if (callbacks.onRename) {
            const renameBtn = this.createButton('Rename', 'btn-outline', () => {
                if (callbacks.onRename) callbacks.onRename(palette);
            });
            container.appendChild(renameBtn);
        }

        const deleteBtn = this.createButton('Delete', 'btn-danger', () => {
            if (callbacks.onDelete) {
                callbacks.onDelete(palette);
            } else {
                if (confirm(`Delete "${palette.name || 'Untitled'}"?`)) {
                    if (typeof StorageService !== 'undefined') {
                        StorageService.deletePalette(palette.id);
                        if (typeof Toast !== 'undefined') {
                            Toast.success('Palette deleted', 1500);
                        }
                    }
                }
            }
        });
        container.appendChild(deleteBtn);
    },

    createButton(text, className, onClick) {
        const btn = document.createElement('button');
        btn.className = `btn btn-small ${className}`;
        btn.textContent = text;
        btn.addEventListener('click', onClick);
        return btn;
    },

    createEditableName(palette, callbacks = {}) {
        const container = document.createElement('div');
        container.className = 'saved-palette-renderer-name-container';
        container.style.display = 'flex';
        container.style.alignItems = 'center';
        container.style.gap = '8px';
        container.style.flex = '1';
        container.style.minWidth = '0';

        const editBtn = document.createElement('button');
        editBtn.className = 'saved-palette-renderer-edit-btn';
        editBtn.style.cssText = `
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            color: var(--text-muted) !important;
            cursor: pointer;
            padding: 4px;
            font-size: 12px;
            transition: color 0.2s ease;
            flex-shrink: 0;
            width: 24px;
            height: 24px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        `;
        editBtn.innerHTML = '<i class="fas fa-pencil-alt"></i>';
        editBtn.title = 'Edit palette name';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'saved-palette-renderer-name';
        nameSpan.style.cssText = `
            font-weight: var(--font-weight-bold);
            color: var(--text-primary);
            font-size: 14px;
            cursor: pointer;
            padding: 4px 6px;
            border-radius: var(--border-radius-sm);
            transition: background 0.2s ease;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            flex: 1;
            line-height: 1.4;
            display: inline-block;
            min-width: 50px;
        `;
        nameSpan.textContent = palette.name || 'Untitled';
        nameSpan.title = palette.name || 'Untitled';
        nameSpan.setAttribute('contenteditable', 'false');

        let isEditing = false;

        const startEditing = () => {
            if (isEditing) return;

            isEditing = true;
            editBtn.style.color = '#FFD700';
            nameSpan.setAttribute('contenteditable', 'true');
            nameSpan.focus();

            const range = document.createRange();
            const selection = window.getSelection();
            range.selectNodeContents(nameSpan);
            selection.removeAllRanges();
            selection.addRange(range);
        };

        const saveEditing = () => {
            if (!isEditing) return;

            let newName = nameSpan.textContent.trim();
            if (newName.length === 0) newName = 'Untitled';

            if (newName !== palette.name) {
                const oldName = palette.name;
                palette.name = newName;
                nameSpan.textContent = newName;
                nameSpan.title = newName;

                if (callbacks.onRename) {
                    callbacks.onRename(palette, oldName);
                } else {
                    if (typeof StorageService !== 'undefined') {
                        StorageService.updatePalette(palette.id, { name: newName });
                        if (typeof Toast !== 'undefined') {
                            Toast.success('Name updated!', 1500);
                        }
                    }
                }
            }

            nameSpan.setAttribute('contenteditable', 'false');
            editBtn.style.color = '';
            isEditing = false;
        };

        nameSpan.addEventListener('click', startEditing);
        nameSpan.addEventListener('blur', saveEditing);
        nameSpan.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                nameSpan.blur();
            }
            if (e.key === 'Escape') {
                nameSpan.textContent = palette.name || 'Untitled';
                nameSpan.blur();
            }
        });

        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            startEditing();
        });

        container.appendChild(editBtn);
        container.appendChild(nameSpan);

        return container;
    },

    updatePaletteItem(item, palette, callbacks = {}, options = {}) {
        if (!item || !palette) return item;

        const nameEl = item.querySelector('.saved-palette-renderer-name');
        if (nameEl && !nameEl.getAttribute('contenteditable') === 'true') {
            nameEl.textContent = palette.name || 'Untitled';
            nameEl.title = palette.name || 'Untitled';
        }

        const previewContainer = item.querySelector('.saved-palette-renderer-preview');
        if (previewContainer) {
            previewContainer.innerHTML = '';
            const maxSwatches = options.maxSwatches || 5;
            this.createColorPreview(previewContainer, palette.colors, maxSwatches, callbacks);
        }

        const dateEl = item.querySelector('.saved-palette-renderer-date');
        if (dateEl && palette.timestamp) {
            dateEl.textContent = new Date(palette.timestamp).toLocaleDateString();
        }

        return item;
    }
};

if (typeof window !== 'undefined') {
    window.SavedPaletteRenderer = SavedPaletteRenderer;
}