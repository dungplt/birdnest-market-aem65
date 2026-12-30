// Dialog of the Post List: offers the tags of the backend in the tag fields. An author can also type a code.
// ES5 syntax: AEM can minify this file with a tool that knows no newer syntax.
(function (document) {
  'use strict';

  var LIST_ID = 'bn-dialog-tags';

  function loadTags(list) {
    var frame = document.getElementById('ContentFrame');
    var main = frame && frame.contentDocument.querySelector('main[data-api-url]');
    if (!main) {
      return;
    }
    fetch(main.getAttribute('data-api-url') + '/api/tags').then(function (response) {
      return response.ok ? response.json() : [];
    }).then(function (tags) {
      tags.forEach(function (tag) {
        var option = document.createElement('option');
        option.value = tag.code;
        option.label = tag.nameEn + ' / ' + tag.nameVi + (tag.special ? ' (special)' : '');
        list.appendChild(option);
      });
    }).catch(function () {
      // Without the backend, the author types the code. The next field tries again.
      list.remove();
    });
  }

  document.addEventListener('focusin', function (event) {
    if (event.target.name !== './tagCodes') {
      return;
    }
    event.target.setAttribute('list', LIST_ID);
    if (!document.getElementById(LIST_ID)) {
      var list = document.createElement('datalist');
      list.id = LIST_ID;
      document.body.appendChild(list);
      loadTags(list);
    }
  });
}(document));
