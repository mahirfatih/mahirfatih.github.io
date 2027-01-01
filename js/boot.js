try {
    var d = document.documentElement;
    var t = localStorage.getItem('theme');
    d.dataset.theme = (t === 'light' || t === 'dark') ? t
        : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var l = localStorage.getItem('lang');
    if (l === 'en' || l === 'tr') { d.dataset.lang = l; d.lang = l; }

    /* Resolve the active view before first paint: hash wins, then saved tab. */
    var ORDER = ['terminal', 'blueprint', 'editorial'];
    var hash = (location.hash || '').replace(/^#/, '');
    var tab = ORDER.indexOf(hash) !== -1 ? hash : (localStorage.getItem('activeTab') || 'terminal');
    if (ORDER.indexOf(tab) === -1) tab = 'terminal';
    d.dataset.tab = tab;
    d.dataset.design = tab;
    var KNOWN_FONTS = ['jetbrains', 'cousine', 'cascadia', 'firacode', 'hack', 'victor',
        'plex', 'inconsolata', 'maple', 'geist', 'departure', 'tiny5', 'monaspace',
        'commit', 'sourcecode', 'martian', 'space', 'atkinson', 'intelone', 'overpass',
        'fragment', 'azeret', 'recursive', 'spline', 'notomono', 'openmono',
        'openmononerd', 'plexsans', 'plexcond'];
    var font = localStorage.getItem('font:' + tab) || (tab === 'terminal' ? 'jetbrains' : 'plexsans');
    if (KNOWN_FONTS.indexOf(font) === -1) font = tab === 'terminal' ? 'jetbrains' : 'plexsans';
    d.dataset.font = font;

    /* Preload the faces actually used, including a saved non-default font. */
    var VARIABLE_FACES = {
        jetbrains: ['jetbrains-latin', 'jetbrains-latin-ext'],
        plexsans: ['plexsans-latin', 'plexsans-latin-ext'],
        plexcond: ['plexcond-latin', 'plexcond-latin-ext']
    };
    var SINGLE_WEIGHT = { departure: 1, tiny5: 1, fragment: 1 };
    function facesFor(id) {
        if (VARIABLE_FACES[id]) return VARIABLE_FACES[id].slice();
        var names = [id + '-regular'];
        if (!SINGLE_WEIGHT[id]) names.push(id + '-bold');
        return names;
    }
    var faces = facesFor(font);
    if (tab === 'blueprint') faces = faces.concat(['plexcond-latin']);
    faces = faces.filter(function (name, i) { return faces.indexOf(name) === i; });
    faces.forEach(function (name) {
        var link = document.createElement('link');
        link.rel = 'preload';
        link.href = '/fonts/' + name + '.woff2';
        link.as = 'font';
        link.type = 'font/woff2';
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
    });
} catch (e) { /* private mode: defaults stay */ }
