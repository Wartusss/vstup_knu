(() => {
  const frame = document.getElementById('admissions-google-map');
  if (!frame) return;

  const urls = {
    route:
      'https://maps.google.com/maps?saddr=%D0%BC%D0%B5%D1%82%D1%80%D0%BE+%D0%92%D0%B8%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%BE%D0%B2%D0%B8%D0%B9+%D1%86%D0%B5%D0%BD%D1%82%D1%80%2C+%D0%9A%D0%B8%D1%97%D0%B2&daddr=%D0%9F%D0%A0%D0%98%D0%99%D0%9C%D0%90%D0%9B%D0%AC%D0%9D%D0%90+%D0%9A%D0%9E%D0%9C%D0%86%D0%A1%D0%86%D0%AF+%D0%9A%D0%9D%D0%A3+%D1%96%D0%BC%D0%B5%D0%BD%D1%96+%D0%A2%D0%B0%D1%80%D0%B0%D1%81%D0%B0+%D0%A8%D0%B5%D0%B2%D1%87%D0%B5%D0%BD%D0%BA%D0%B0%2C+%D0%BF%D1%80%D0%BE%D1%81%D0%BF%D0%B5%D0%BA%D1%82+%D0%90%D0%BA%D0%B0%D0%B4%D0%B5%D0%BC%D1%96%D0%BA%D0%B0+%D0%93%D0%BB%D1%83%D1%88%D0%BA%D0%BE%D0%B2%D0%B0%2C+4%D0%95%2C+%D0%9A%D0%B8%D1%97%D0%B2%2C+02000&dirflg=w&hl=uk&z=16&output=embed',
    destination:
      'https://maps.google.com/maps?q=%D0%9F%D0%A0%D0%98%D0%99%D0%9C%D0%90%D0%9B%D0%AC%D0%9D%D0%90+%D0%9A%D0%9E%D0%9C%D0%86%D0%A1%D0%86%D0%AF+%D0%9A%D0%9D%D0%A3+%D1%96%D0%BC%D0%B5%D0%BD%D1%96+%D0%A2%D0%B0%D1%80%D0%B0%D1%81%D0%B0+%D0%A8%D0%B5%D0%B2%D1%87%D0%B5%D0%BD%D0%BA%D0%B0%2C+%D0%BF%D1%80%D0%BE%D1%81%D0%BF%D0%B5%D0%BA%D1%82+%D0%90%D0%BA%D0%B0%D0%B4%D0%B5%D0%BC%D1%96%D0%BA%D0%B0+%D0%93%D0%BB%D1%83%D1%88%D0%BA%D0%BE%D0%B2%D0%B0%2C+4%D0%95%2C+%D0%9A%D0%B8%D1%97%D0%B2%2C+02000&hl=uk&z=17&output=embed',
  };

  const stage = frame.closest('.acm-stage');
  const controls = [...document.querySelectorAll('[data-google-map-action]')];

  const setLoading = (loading) => stage?.classList.toggle('is-map-loading', loading);

  frame.addEventListener('load', () => setLoading(false));

  controls.forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.googleMapAction;
      if (!urls[action]) return;

      setLoading(true);
      frame.src = urls[action];
    });
  });

  setLoading(true);
  window.setTimeout(() => setLoading(false), 8000);
})();
