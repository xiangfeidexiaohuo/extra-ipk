// Extracted from luasrc/view/openclash/config_merge_editor.htm - edit this file, not the template.
// <%:Message%> markers and <%=...%> islands are compiled server-side by the "openclash/translate_js" controller action.

var ocIcons = ocEditorIcons(18);

// Uses EditorView.updateListener instead of view.dispatch override.
// dispatch() can receive TransactionSpec objects which lack docChanged.

function config_merge_editor(id, id2, target, target2, readOnly, readOnly2, wid, height) {
    id.style.display = "none";
    id2.style.display = "none";

    var descr = document.getElementById("my_editor_div");
    var cbiMap = target.closest('.cbi-map');
    var sectionTable = cbiMap ? cbiMap.querySelector('.cbi-section') : null;
    if (!cbiMap || !sectionTable) return;

    cbiMap.classList.add('oc');
    var wrapper = document.createElement('div');
    wrapper.classList.add('cbi-section-card');
    while (cbiMap.firstChild) {
        wrapper.appendChild(cbiMap.firstChild);
    }
    cbiMap.appendChild(wrapper);

    descr.style.display = "flex";
    wrapper.insertBefore(descr, sectionTable);

    var editorCell = target.parentNode;
    editorCell.classList.add('oc-merge-cell');

    var toggleBtn = document.getElementById('oc-merge-toggle-btn');
    if (toggleBtn) {
        editorCell.appendChild(toggleBtn);
        toggleBtn.style.display = 'flex';
        toggleBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleMergeView();
        };
    }

    var helpEl = document.getElementById('oc-merge-help');
    if (helpEl) {
        helpEl.classList.remove('oc-hidden');
        var helpNormal = document.getElementById('oc-merge-help-normal');
        var helpMerge = document.getElementById('oc-merge-help-merge');
        if (helpNormal) helpNormal.innerHTML = ocEditorHelpHtml(false);
        if (helpMerge) helpMerge.innerHTML = ocEditorHelpHtml(true);
        var footer = document.createElement('div');
        footer.className = 'config-editor-footer oc-merge-footer';
        var statusDiv = document.createElement('div');
        statusDiv.className = 'config-editor-status';
        var mergeModeLabel = document.createElement('span');
        mergeModeLabel.id = 'oc-merge-mode-label';
        mergeModeLabel.style.display = 'none';
        mergeModeLabel.textContent = '<%:Compare mode: left(Original Config), right(Runtime Config)%>';
        statusDiv.appendChild(mergeModeLabel);
        var statusText = document.createElement('span');
        statusText.id = 'oc-merge-status-text';
        statusDiv.appendChild(statusText);
        var helpDiv = document.createElement('div');
        helpDiv.className = 'config-editor-help';
        helpDiv.appendChild(helpEl);
        footer.appendChild(statusDiv);
        footer.appendChild(helpDiv);
        wrapper.insertBefore(footer, sectionTable.nextSibling);
        updateMergeHelpText(false);
    }

    var configFileName = '';
    var sectionDescr = wrapper.querySelector('.cbi-section-descr');
    if (sectionDescr) {
        sectionDescr.classList.add('config-editor-header', 'config-editor-title', 'oc-merge-section-descr');
        var nameNode = sectionDescr.querySelector('strong') || sectionDescr.querySelector('b');
        configFileName = nameNode ? nameNode.textContent.trim() : '';
        if (!configFileName) {
            var text = sectionDescr.textContent.trim();
            var idx = text.indexOf(':');
            if (idx > 0) configFileName = text.substring(idx + 1).trim();
        }
        sectionDescr.innerHTML = '';
        var nameSpan = document.createElement('span');
        nameSpan.id = 'config-file-name';
        nameSpan.className = 'config-file-name';
        nameSpan.textContent = configFileName;
        sectionDescr.appendChild(nameSpan);
        wrapper.insertBefore(sectionDescr, descr);
    }

    target2.parentNode.style.display = "none";
    target.parentNode.colSpan = 2;
    target.classList.add('oc-merge-area');

    var editorHost = document.createElement('div');
    editorHost.className = 'oc-merge-editor-host';
    var sidePanel = document.getElementById('editor-side-panel');
    if (sidePanel) {
        target.appendChild(sidePanel);
        sidePanel.classList.remove('oc-hidden');
        var sideToggle = document.getElementById('editor-side-toggle');
        ocSetEditorSideCollapsed(sidePanel, sideToggle, ocEditorSideStoredState(), false);
        if (sideToggle) {
            sideToggle.addEventListener('click', function() {
                ocSetEditorSideCollapsed(sidePanel, sideToggle, !sidePanel.classList.contains('rail'), true);
            });
        }
        var newFileBtn = document.getElementById('editor-new-file');
        if (newFileBtn) newFileBtn.addEventListener('click', createConfigFileFromPanel);
    }
    target.appendChild(editorHost);
    ocHideLoading(target);
    ocWatchEditorSideWidth(target);

    var useContent = id.value || '';
    var defContent = id2.value || '';
    var showUse = useContent !== '';

    window.mergeEditorState = {
        id: id,
        id2: id2,
        target: target,
        target2: target2,
        host: editorHost,
        wid: wid,
        height: height,
        isMerge: false,
        showUse: showUse,
        useContent: useContent,
        loadedUse: useContent,
        defContent: defContent,
        currentFile: configFileName ? '/etc/openclash/config/' + configFileName : '',
        instance: null,
        readOnlyCompartment: null,
        programmaticChange: false,
        sideLoadId: 0,
        switchSeq: 0
    };
    if (window.mergeEditorState.currentFile) setMergeFormTarget(window.mergeEditorState.currentFile);

    createSingleMergeEditor(showUse ? useContent : defContent, !showUse);

    updateMergeToggleBtn();
    updateMergeTabs(false);
    if (sidePanel) loadMergeSideFiles();

    var tabOriginal = document.getElementById('tab-original-config');
    var tabRuntime = document.getElementById('tab-runtime-config');

    if (tabOriginal) {
        tabOriginal.onclick = function(e) {
            e.preventDefault();
            var state = window.mergeEditorState;
            if (!state) return;
            if (state.instance) {
                if (state.isMerge && state.instance.a && state.instance.a.state) {
                    state.useContent = state.instance.a.state.doc.toString();
                } else if (!state.isMerge && state.instance.state) {
                    var cur = state.instance.state.doc.toString();
                    if (state.showUse) state.useContent = cur;
                }
            }
            if (state.isMerge) {
                state.showUse = true;
                createSingleMergeEditor(state.useContent, false);
                document.getElementById('my_editor_div').classList.remove('oc-hidden');
            } else if (!state.showUse) {
                state.showUse = true;
                switchSingleTab(state.useContent, false);
            }
            updateMergeToggleBtn();
            updateMergeTabs(false);
        };
    }

    if (tabRuntime) {
        tabRuntime.onclick = function(e) {
            e.preventDefault();
            var state = window.mergeEditorState;
            if (!state) return;
            if (state.instance) {
                if (state.isMerge && state.instance.a && state.instance.a.state) {
                    state.useContent = state.instance.a.state.doc.toString();
                } else if (!state.isMerge && state.instance.state) {
                    var cur = state.instance.state.doc.toString();
                    if (state.showUse) state.useContent = cur;
                }
            }
            if (state.isMerge) {
                state.showUse = false;
                createSingleMergeEditor(state.defContent, true);
                document.getElementById('my_editor_div').classList.remove('oc-hidden');
            } else if (state.showUse) {
                state.showUse = false;
                switchSingleTab(state.defContent, true);
            }
            updateMergeToggleBtn();
            updateMergeTabs(false);
        };
    }
}

function switchSingleTab(content, readOnly) {
    var state = window.mergeEditorState;
    if (!state || !state.instance || state.isMerge) return;

    var view = state.instance;
    state.programmaticChange = true;
    view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: content }
    });
    if (state.readOnlyCompartment) {
        view.dispatch({
            effects: state.readOnlyCompartment.reconfigure(
                readOnly ? CM6.EditorState.readOnly.of(true) : []
            )
        });
    }
    state.programmaticChange = false;
}

function createSingleMergeEditor(content, readOnly) {
    var state = window.mergeEditorState;
    if (!state) return;
    destroyMergeInstance();

    var host = state.host || state.target;
    if (host) {
        var orphans = host.querySelectorAll('.cm-editor, .cm-mergeView');
        for (var i = 0; i < orphans.length; i++) { orphans[i].remove(); }
    }
    if (state.target) {
        state.target.classList.add('oc-merge-area');
        if (state.target.parentNode) state.target.parentNode.colSpan = 2;
    }

    ocShowLoading(host, '<%:Loading...%>');

    var isDark = ocIsDarkBackground(document.body);
    var exts = ocYamlEditorExtensions(isDark);
    var readOnlyComp = new CM6.Compartment();
    exts.push(readOnlyComp.of(readOnly ? CM6.EditorState.readOnly.of(true) : []));
    state.readOnlyCompartment = readOnlyComp;

    exts.push(CM6.EditorView.updateListener.of(function(update) {
        if (update.docChanged && !state.programmaticChange) {
            state.id.value = update.state.doc.toString();
            state.useContent = update.state.doc.toString();
        }
    }));

    var mergeStatus = document.querySelector('.oc-merge-footer .config-editor-status');
    if (mergeStatus) mergeStatus.classList.add('oc-hidden');
    var mergeLabel = document.getElementById('oc-merge-mode-label');
    if (mergeLabel) mergeLabel.style.display = 'none';

    var view = new CM6.EditorView({
        state: CM6.EditorState.create({ doc: content, extensions: exts }),
        parent: host
    });
    var btn = document.getElementById('oc-merge-toggle-btn');
    if (btn && view.dom) view.dom.appendChild(btn);
    if (state.wid && state.height) {
        view.dom.style.width = state.wid;
        view.dom.style.height = state.height;
    }
    if (CM6.primeEditorLayout) CM6.primeEditorLayout(view);
    state.instance = view;
    state.isMerge = false;

    if (CM6.mirrorThemeScrollbar) CM6.mirrorThemeScrollbar();

    ocHideLoading(host);
}

function renderMergeView() {
    var state = window.mergeEditorState;
    if (!state) return;
    destroyMergeInstance();

    var host = state.host || state.target;
    if (host) {
        var orphans = host.querySelectorAll('.cm-editor');
        for (var i = 0; i < orphans.length; i++) { orphans[i].remove(); }
    }
    if (state.target) {
        state.target.classList.add('oc-merge-area');
        if (state.target.parentNode) state.target.parentNode.colSpan = 2;
    }

    ocShowLoading(host, '<%:Loading...%>');

    var isDark = ocIsDarkBackground(document.body);
    var topSearch = (CM6 && CM6.topSearchExtension) ? CM6.topSearchExtension() : null;
      var extA = [CM6.baseExtensions([], { holdRows: 150 }), CM6.themeExtension(isDark), CM6.placeholderExtension('<%:Edit original config...%>'), CM6.yaml(), CM6.yamlLinter(), CM6.lintGutter(), CM6.autocompletion({ override: [CM6.mihomoCompletion] }), CM6.indentUnit.of("  "), CM6.indentMarkerExtension(), CM6.parseAheadExtension()];
      var extB = [CM6.baseExtensions([], { holdRows: 150 }), CM6.themeExtension(isDark), CM6.placeholderExtension('<%:Runtime config (read only)%>'), CM6.yaml(), CM6.indentUnit.of("  "), CM6.indentMarkerExtension(), CM6.EditorState.readOnly.of(true), CM6.parseAheadExtension()];
    if (topSearch) {
        extA.push(topSearch);
        extB.push(topSearch);
    }

    extA.push(CM6.EditorView.updateListener.of(function(update) {
        if (update.docChanged && !state.programmaticChange) {
            state.id.value = update.state.doc.toString();
            state.useContent = update.state.doc.toString();
        }
    }));

    var mv = new CM6.MergeView(Object.assign({
        a: { doc: state.useContent || '', extensions: extA },
        b: { doc: state.defContent || '', extensions: extB },
        parent: host
    }, ocMergeViewOptions({ highlightChanges: window.ocMergeShowDifferences })));

    if (state.wid && state.height) {
        mv.a.dom.style.width = state.wid;
        mv.a.dom.style.height = state.height;
        mv.b.dom.style.width = state.wid;
        mv.b.dom.style.height = state.height;
    }

    if (CM6.primeMergeLayout) CM6.primeMergeLayout(mv);
    if (CM6.mergeScrollSync) CM6.mergeScrollSync(mv);
    if (CM6.mirrorThemeScrollbar) CM6.mirrorThemeScrollbar();

    var btn = document.getElementById('oc-merge-toggle-btn');
    if (btn && mv.dom) mv.dom.appendChild(btn);

    var mergeStatus = document.querySelector('.oc-merge-footer .config-editor-status');
    if (mergeStatus) mergeStatus.classList.remove('oc-hidden');
    var mergeLabel = document.getElementById('oc-merge-mode-label');
    if (mergeLabel) {
        mergeLabel.style.display = '';
        mergeLabel.classList.remove('oc-hidden');
    }

    window.mergeViewInstance = mv;
    window.ocMergeShowDifferences = true;
    state.instance = mv;
    state.isMerge = true;

    ocHideLoading(host);
}

function destroyMergeInstance() {
    var btn = document.getElementById('oc-merge-toggle-btn');
    if (btn) {
        var editorCell = window.mergeEditorState && window.mergeEditorState.target ? window.mergeEditorState.target.parentNode : null;
        if (editorCell) editorCell.appendChild(btn);
    }
    var state = window.mergeEditorState;
    if (state && state.instance) {
        try {
            if (state.instance.a && state.instance.a.destroy) {
                state.instance.a.destroy();
                if (state.instance.b && state.instance.b.destroy) state.instance.b.destroy();
            } else if (state.instance.destroy) {
                state.instance.destroy();
            }
        } catch(e) {}
        state.instance = null;
    }
    window.mergeViewInstance = null;
}

function updateMergeHelpText(isMerge) {
    var helpNormal = document.getElementById('oc-merge-help-normal');
    var helpMerge = document.getElementById('oc-merge-help-merge');
    if (helpNormal) {
        if (isMerge) helpNormal.classList.add('oc-hidden');
        else helpNormal.classList.remove('oc-hidden');
    }
    if (helpMerge) {
        if (isMerge) helpMerge.classList.remove('oc-hidden');
        else helpMerge.classList.add('oc-hidden');
    }
}

function toggleMergeView() {
    var state = window.mergeEditorState;
    if (!state) return;

    if (state.instance) {
        if (state.isMerge && state.instance.a && state.instance.a.state) {
            state.useContent = state.instance.a.state.doc.toString();
        } else if (!state.isMerge && state.instance.state) {
            var cur = state.instance.state.doc.toString();
            if (state.showUse) state.useContent = cur;
        }
    }

    var wasFullscreen = window.ocFullscreenActive;

    if (state.isMerge) {
        state.showUse = true;
        createSingleMergeEditor(state.useContent, false);
        document.getElementById('my_editor_div').classList.remove('oc-hidden');
    } else {
        renderMergeView();
        document.getElementById('my_editor_div').classList.add('oc-hidden');
    }
    updateMergeToggleBtn();
    updateMergeTabs(state.isMerge);
    updateMergeHelpText(state.isMerge);

    if (wasFullscreen && CM6 && CM6.toggleFullscreen) {
        var target = state.instance && state.instance.dom ? state.instance.dom : null;
        if (!target && CM6.getActiveEditor) target = CM6.getActiveEditor();
        if (target) CM6.toggleFullscreen(target);
    }
}

function updateMergeToggleBtn() {
    var btn = document.getElementById('oc-merge-toggle-btn');
    if (!btn) return;
    var state = window.mergeEditorState;
    if (state && state.isMerge) {
        btn.title = '<%:Restore%>';
        btn.innerHTML = ocIcons.SVG_RESTORE;
    } else {
        btn.title = '<%:Compare%>';
        btn.innerHTML = ocIcons.SVG_COMPARE;
    }
}

function updateMergeTabs(isMerge) {
    var tabOriginal = document.getElementById('tab-original-config');
    var tabRuntime = document.getElementById('tab-runtime-config');
    if (!tabOriginal || !tabRuntime) return;
    if (isMerge) {
        tabOriginal.classList.remove('active');
        tabRuntime.classList.remove('active');
    } else {
        var state = window.mergeEditorState;
        if (state && state.showUse) {
            tabOriginal.classList.add('active');
            tabRuntime.classList.remove('active');
        } else {
            tabOriginal.classList.remove('active');
            tabRuntime.classList.add('active');
        }
    }
}

function showMergeStatus(text, sticky) {
    var status = document.querySelector('.oc-merge-footer .config-editor-status');
    var label = document.getElementById('oc-merge-status-text');
    if (!status || !label) return;
    status.classList.remove('oc-hidden');
    label.textContent = text;
    clearTimeout(showMergeStatus.timer);
    if (sticky) return;
    showMergeStatus.timer = setTimeout(function() {
        label.textContent = '';
        var state = window.mergeEditorState;
        if (!(state && state.isMerge)) status.classList.add('oc-hidden');
    }, 3000);
}

// setMergeFormTarget pins the form action and page URL to the edited file: the server-rendered
// action has no query string, so a page opened with ?oc_edit_target=... would save into the active
// config, and a refresh would fall back to whatever the URL still names.
function setMergeFormTarget(path) {
    var state = window.mergeEditorState;
    var form = state && state.id ? state.id.form : null;
    if (!form) return;
    var base = (form.getAttribute('action') || '').split('?')[0];
    if (!base) return;
    var target = 'oc_edit_target=' + encodeURIComponent(path);
    form.setAttribute('action', base + '?' + target);
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    var parts = (window.location.search || '').replace(/^\?/, '').split('&');
    var kept = [];
    for (var i = 0; i < parts.length; i++) {
        if (parts[i] && parts[i].indexOf('oc_edit_target=') !== 0) kept.push(parts[i]);
    }
    kept.push(target);
    try {
        window.history.replaceState(window.history.state, '', window.location.pathname + '?' + kept.join('&') + (window.location.hash || ''));
    } catch (e) {}
}

function updateMergeSideActive(path) {
    var list = document.getElementById('editor-side-list');
    if (!list) return;
    var items = list.querySelectorAll('.editor-item');
    for (var i = 0; i < items.length; i++) {
        items[i].classList.toggle('active', items[i].dataset.file === path);
    }
}

function loadMergeSideFiles() {
    var state = window.mergeEditorState;
    if (!state) return Promise.resolve();
    var seq = ++state.sideLoadId;
    return ocFetchConfigFileList().then(function(data) {
        if (window.mergeEditorState !== state || state.sideLoadId !== seq) return;
        var count = ocRenderConfigSideItems(document.getElementById('editor-side-list'), data, state.currentFile, requestConfigSwitch, {
            setStatus: function(text, sticky) { showMergeStatus(text, sticky); },
            reloadList: function(selectPath) {
                loadMergeSideFiles().then(function() {
                    if (selectPath) requestConfigSwitch(selectPath);
                });
            }
        });
        var countEl = document.getElementById('editor-side-count');
        if (countEl) countEl.textContent = count;
        var files = (data && data.files) || [];
        var exists = files.some(function(f) {
            return (f.path || ('/etc/openclash/config/' + f.name)) === state.currentFile;
        });
        if (!exists) {
            var fallback = (data && data.current) || (files.length ? (files[0].path || ('/etc/openclash/config/' + files[0].name)) : '');
            if (fallback) switchConfigFile(fallback);
            else showMergeStatus('<%:No config files found%>', false);
        }
    }).catch(function() {});
}

function requestConfigSwitch(path) {
    var state = window.mergeEditorState;
    if (!state || !path || path === state.currentFile) return;
    if (state.useContent !== state.loadedUse) {
        ocConfirm({
            title: '<%:Discard unsaved changes?%>',
            body: '<%:The edits in this form will be lost.%>',
            buttons: [
                { label: '<%:Keep editing%>', value: null },
                { label: '<%:Discard%>', value: 'discard', kind: 'danger' }
            ]
        }).then(function(choice) {
            if (choice === 'discard') switchConfigFile(path);
        });
        return;
    }
    switchConfigFile(path);
}

function applyMergeEditorDoc(view, content) {
    var state = window.mergeEditorState;
    if (!view || !view.state || !view.state.doc) return;
    var was = state.programmaticChange;
    state.programmaticChange = true;
    try {
        ocApplyEditorContent(view, content);
    } finally {
        state.programmaticChange = was;
    }
}

function switchConfigFile(path) {
    var state = window.mergeEditorState;
    if (!state) return;
    var name = path.split('/').pop();
    var host = state.host || state.target;
    var seq = ++state.switchSeq;
    ocShowLoading(host, '<%:Loading config file...%>');
    Promise.all([ocReadConfigFile(path), ocReadRuntimeConfig(name)]).then(function(contents) {
        if (window.mergeEditorState !== state || state.switchSeq !== seq) return;
        state.currentFile = path;
        state.useContent = contents[0];
        state.loadedUse = contents[0];
        state.defContent = contents[1];
        state.id.value = contents[0];
        state.id2.value = contents[1];
        var chip = document.getElementById('config-file-name');
        if (chip) chip.textContent = name;
        updateMergeSideActive(path);
        setMergeFormTarget(path);
        if (state.isMerge && state.instance && state.instance.a && state.instance.b) {
            applyMergeEditorDoc(state.instance.a, contents[0]);
            applyMergeEditorDoc(state.instance.b, contents[1]);
        } else if (state.instance) {
            applyMergeEditorDoc(state.instance, state.showUse ? contents[0] : contents[1]);
        }
        ocHideLoading(host);
    }).catch(function() {
        if (window.mergeEditorState !== state || state.switchSeq !== seq) return;
        ocHideLoading(host);
        showMergeStatus('<%:Load failed%>', false);
    });
}

function createConfigFileFromPanel() {
    if (!window.mergeEditorState) return;
    ocOpenConfigUploadModal('ocRefreshConfigSideAfterChange()', function(text, sticky) {
        showMergeStatus(text, sticky);
    });
}

function ocNotifyMergeConfigFileChanged(file) {
    var state = window.mergeEditorState;
    if (!state || !state.currentFile || state.currentFile !== file) return;
    if (state.useContent !== state.loadedUse) return;
    switchConfigFile(file);
}

ocRegisterEditorHotkeys();
