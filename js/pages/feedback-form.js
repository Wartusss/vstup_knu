(() => {
  const input = document.getElementById('file');
  if (!input) return;

  const fileName = input.closest('.account-file-upload')?.querySelector('.account-file-name');
  if (!fileName) return;

  input.addEventListener('change', () => {
    fileName.textContent =
      input.files && input.files.length
        ? input.files[0].name
        : fileName.dataset.empty || 'Файл не обрано';
  });
})();
