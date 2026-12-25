import type { Content } from '../content/schema.ts';

const MAX_IMAGE_EDGE = 1800;

/** Phone photos are huge. Shrink them here, so pages stay fast. */
async function shrinkImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  const image = await createImageBitmap(file);
  const scale = MAX_IMAGE_EDGE / Math.max(image.width, image.height);
  if (scale >= 1) return file;
  const canvas = new OffscreenCanvas(Math.round(image.width * scale), Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: file.type, quality: 0.85 });
}

async function upload(file: File): Promise<{ id: string; name: string }> {
  const response = await fetch(`/admin/api/files?name=${encodeURIComponent(file.name)}`, {
    method: 'POST',
    body: await shrinkImage(file),
  });
  const result = (await response.json()) as { id: string; name: string; error?: string };
  if (!response.ok) throw new Error(result.error ?? 'The upload failed.');
  return result;
}

const reasonFor = (error: unknown) => (error instanceof Error ? error.message : 'The upload failed.');

// "Upload new" beside a file field: upload, then select the new file.
for (const field of document.querySelectorAll<HTMLElement>('[data-file-field]')) {
  const select = field.querySelector('select')!;
  const input = field.querySelector<HTMLInputElement>('input[type=file]')!;
  const state = field.querySelector('[data-upload-state]')!;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    state.textContent = `Uploading ${file.name}`;
    try {
      const { id, name } = await upload(file);
      select.add(new Option(name, id, true, true));
      state.textContent = 'Uploaded. Save to use it.';
    } catch (error) {
      state.textContent = `${file.name} wasn't uploaded. ${reasonFor(error)}`;
    }
    input.value = '';
  });
}

// The Files page: several at once, by picking or dropping.
const drop = document.querySelector<HTMLElement>('[data-drop]');
if (drop) {
  const log = document.querySelector<HTMLElement>('[data-upload-log]')!;
  const uploadAll = async (files: FileList) => {
    let failed = false;
    for (const file of files) {
      const line = document.createElement('li');
      line.textContent = `Uploading ${file.name}`;
      log.appendChild(line);
      try {
        await upload(file);
        line.textContent = `Uploaded ${file.name}`;
      } catch (error) {
        failed = true;
        line.textContent = `${file.name} wasn't uploaded. ${reasonFor(error)}`;
      }
    }
    if (!failed) location.reload();
  };
  drop.querySelector('input')!.addEventListener('change', (event) => {
    const { files } = event.target as HTMLInputElement;
    if (files?.length) uploadAll(files);
  });
  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.classList.remove('over');
    if (event.dataTransfer?.files.length) uploadAll(event.dataTransfer.files);
  });
}

// Keeps the recruiter PDF in step with the site. Each admin page checks, so a
// save that got interrupted is caught on the next visit.
async function refreshResume() {
  const state = document.querySelector('[data-pdf-state]')!;
  const check = await fetch('/admin/api/resume');
  if (!check.ok) return;
  const status: { stale: boolean; fingerprint: string; content: Content } = await check.json();
  if (!status.stale) return;
  state.textContent = 'Updating the recruiter PDF';
  const { buildResume } = await import('../resume/pdf.ts');
  const pdf = await buildResume(status.content);
  const saved = await fetch(`/admin/api/resume?fingerprint=${status.fingerprint}`, {
    method: 'PUT',
    body: new Blob([pdf as Uint8Array<ArrayBuffer>]),
  });
  if (!saved.ok) throw new Error('The PDF could not be stored.');
  state.textContent = 'Recruiter PDF is up to date';
}
refreshResume().catch((error) => {
  console.error(error);
  document.querySelector('[data-pdf-state]')!.textContent =
    "The recruiter PDF didn't update. Reload this page to try again.";
});
