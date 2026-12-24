import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { env } from '@/config/env';
import { api } from '@/lib/http';
import { FormField } from './form-field';
import { ImageUpload } from './image-upload';

vi.mock('@/config/env', () => ({
  env: { dataProvider: 'rest', authMode: 'cookie', apiUrl: 'http://api.test', backendUrl: 'http://api.test' },
}));

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const png = () => new File([PNG], 'logo.png', { type: 'image/png' });

beforeEach(() => {
  env.dataProvider = 'rest';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup(props: Partial<React.ComponentProps<typeof ImageUpload>> = {}) {
  const onChange = vi.fn();
  render(
    <FormField label="Logo">
      {(field) => <ImageUpload {...field} onChange={onChange} {...props} />}
    </FormField>,
  );
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { data: { url: '/storage/logo.png' } } });
  return { onChange, post, input: screen.getByLabelText<HTMLInputElement>(/^Logo/) };
}

test('uploads to the backend and returns its URL', async () => {
  const { input, onChange, post } = setup({ folder: 'settings' });
  const file = png();
  await userEvent.upload(input, file);
  await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith('/storage/logo.png'));
  const [url, body] = post.mock.calls[0];
  expect(url).toBe('/upload');
  expect((body as FormData).get('file')).toEqual(file);
  expect((body as FormData).get('folder')).toBe('settings');
});

test.each([
  ['an SVG', new File(['<svg onload="alert(1)"/>'], 'x.svg', { type: 'image/svg+xml' })],
  ['an SVG renamed to PNG', new File(['<svg onload="alert(1)"/>'], 'x.png', { type: 'image/png' })],
  ['a PNG that claims to be an SVG', new File([PNG], 'x.svg', { type: 'image/svg+xml' })],
])('refuses %s and announces it', async (_, file) => {
  const { input, onChange, post } = setup();
  // Dropped files skip the `accept` filter of the input.
  fireEvent.drop(input, { dataTransfer: { files: [file] } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PNG, JPEG, GIF or WebP image.');
  expect(input).toBeInvalid();
  expect(post).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
});

test('refuses a file that is too large', async () => {
  const { input, post } = setup({ maxSize: 0.000001 });
  await userEvent.upload(input, png());
  expect(await screen.findByRole('alert')).toHaveTextContent('must be smaller');
  expect(post).not.toHaveBeenCalled();
});

test('shows the reason from the server and allows a retry', async () => {
  const { input, onChange, post } = setup();
  post.mockRejectedValueOnce({ statusCode: 422, message: 'Invalid', errors: { file: ['Too wide.'] } });
  await userEvent.upload(input, png());
  expect(await screen.findByRole('alert')).toHaveTextContent('Too wide.');
  await userEvent.upload(input, png());
  await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('downscales to a data URL without a backend', async () => {
  env.dataProvider = 'demo';
  const close = vi.fn();
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 2048, height: 1024, close }));
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;base64,AAAA');

  const { input, onChange, post } = setup();
  await userEvent.upload(input, png());
  await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith('data:image/webp;base64,AAAA'));
  expect(drawImage).toHaveBeenCalledExactlyOnceWith(expect.anything(), 0, 0, 512, 256);
  expect(close).toHaveBeenCalledOnce();
  expect(post).not.toHaveBeenCalled();
});

test('shows the current image, which can be removed', async () => {
  const { input, onChange } = setup({ value: '/storage/logo.png' });
  expect(screen.getByRole('img', { name: 'Preview' })).toHaveAttribute('src', 'http://api.test/storage/logo.png');
  await userEvent.click(screen.getByRole('button', { name: 'Remove image' }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('');
  expect(input).toHaveFocus();
});

test('reports a running upload, and removing the image cancels it', async () => {
  const onUploadingChange = vi.fn();
  const { input, onChange, post } = setup({ value: '/storage/old.png', onUploadingChange });
  let finish: (value: unknown) => void = () => {};
  post.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await userEvent.upload(input, png());
  await waitFor(() => expect(post).toHaveBeenCalledOnce());
  expect(onUploadingChange).toHaveBeenLastCalledWith(true);

  await userEvent.click(screen.getByRole('button', { name: 'Remove image' }));
  expect(onUploadingChange).toHaveBeenLastCalledWith(false);
  await act(async () => finish({ data: { data: { url: '/storage/new.png' } } }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('');
});
