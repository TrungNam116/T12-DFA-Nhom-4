import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Workbench from '../src/ui/screens/Workbench';

const run = () => fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra tương đương' }));
const view = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const editor = (side: 'A' | 'B') => within(screen.getByRole('region', { name: 'DFA ' + side }));

describe('Bàn làm việc T12', () => {
  it('tìm 01 và chạy cùng chuỗi trên hai máy với kết quả khác nhau', () => {
    render(<Workbench/>);
    run();
    const verdict = within(screen.getByRole('region', { name: 'Kết luận' }));
    expect(verdict.getByText('L(A) ≠ L(B)')).toBeInTheDocument();
    expect(verdict.getByText('01')).toBeInTheDocument();
    fireEvent.click(verdict.getByRole('button', { name: 'Nạp phản ví dụ lên băng' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bước sau' }));
    fireEvent.keyDown(screen.getByRole('tabpanel'), { key: 'ArrowRight' });
    expect(editor('A').getByText('Chấp nhận')).toBeInTheDocument();
    expect(editor('B').getByText('Từ chối')).toBeInTheDocument();
    const steps = within(screen.getByRole('list', { name: 'Các bước đã đọc' }));
    expect(steps.getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Bắt đầu · A ở q0 · B ở q0',
      'Bước 1 · đọc 0 · A: q0 → q1 · B: q0 → q0',
      'Bước 2 · đọc 1 · A: q1 → q2 · B: q0 → q1',
      'Kết quả · A chấp nhận, B từ chối',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Bước trước' }));
    expect(steps.getAllByRole('listitem')).toHaveLength(2);
  });

  it('nạp mẫu chữ và dấu rồi chạy chuỗi a@ trên hai DFA', () => {
    render(<Workbench/>);
    fireEvent.change(screen.getByRole('combobox', { name: 'Chọn mẫu DFA' }), { target: { value: 'letters-signs' } });
    const input = screen.getByRole('textbox', { name: 'Chuỗi w' });
    expect(input).toHaveAccessibleDescription(/@.*a.*b/);
    fireEvent.change(input, { target: { value: 'a@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Chạy chuỗi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bước sau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bước sau' }));
    expect(editor('A').getByText('Chấp nhận')).toBeInTheDocument();
    expect(editor('B').getByText('Từ chối')).toBeInTheDocument();
  });

  it('nhập văn phạm, báo quy tắc sai rồi sinh hai DFA và tìm phản ví dụ', () => {
    const { container } = render(<Workbench/>);
    const dialog = container.querySelector<HTMLDialogElement>('.re-dialog')!;
    dialog.showModal ??= () => dialog.setAttribute('open', '');
    dialog.close ??= () => dialog.removeAttribute('open');
    fireEvent.click(screen.getByRole('button', { name: 'Sinh từ RE / văn phạm' }));
    const form = within(screen.getByRole('dialog', { name: 'Sinh hai DFA' }));
    fireEvent.change(form.getByRole('combobox', { name: 'Nguồn' }), { target: { value: 'grammar' } });
    const right = within(form.getByRole('group', { name: 'Văn phạm B' }));
    const rules = right.getByRole('textbox', { name: 'Luật sinh P' });
    fireEvent.change(rules, { target: { value: 'S → aSb' } });
    fireEvent.click(form.getByRole('button', { name: 'Sinh hai DFA' }));
    expect(form.getByRole('alert')).toHaveTextContent(/Văn phạm B.*Dòng 1/);
    fireEvent.change(rules, { target: { value: 'S → Sb | abb' } });
    fireEvent.click(form.getByRole('button', { name: 'Sinh hai DFA' }));
    expect(dialog).not.toHaveAttribute('open');
    run();
    const verdict = within(screen.getByRole('region', { name: 'Kết luận' }));
    expect(verdict.getByText('L(A) ≠ L(B)')).toBeInTheDocument();
    expect(verdict.getByText('ab')).toBeInTheDocument();
  });

  it('giữ JSON chưa áp dụng khi đổi góc nhìn và ngăn so sánh dữ liệu cũ', () => {
    render(<Workbench/>);
    fireEvent.click(editor('A').getByRole('button', { name: 'JSON / JFLAP' }));
    fireEvent.change(editor('A').getByRole('textbox', { name: 'Dữ liệu DFA A' }), { target: { value: '{' } });
    view('Đồ thị tích');
    view('Thiết kế & so sánh');
    expect(editor('A').getByRole('textbox', { name: 'Dữ liệu DFA A' })).toHaveValue('{');
    run();
    expect(screen.getByText(/Áp dụng hoặc hủy phần JSON đang chỉnh/)).toBeInTheDocument();
  });

  it('đổi cạnh trong bảng, cập nhật đồ thị và làm mất kết quả cũ', () => {
    render(<Workbench/>);
    run();
    fireEvent.click(editor('A').getByRole('button', { name: 'Bảng chuyển' }));
    fireEvent.change(editor('A').getByRole('combobox', { name: 'DFA A δ(q0, 0)' }), { target: { value: '' } });
    expect(screen.getByText('Chưa kiểm tra')).toBeInTheDocument();
    run();
    expect(editor('A').getByText('q_dead')).toBeInTheDocument();
  });

  it('áp dụng tập trạng thái nhập tay và giữ cạnh giữa các trạng thái còn lại', () => {
    render(<Workbench/>);
    const a = editor('A');
    fireEvent.click(a.getByRole('button', { name: 'Sửa đồ thị' }));
    const states = a.getByRole('textbox', { name: 'Tập trạng thái Q' });
    const apply = a.getByRole('button', { name: 'Áp dụng Q' });
    fireEvent.change(states, { target: { value: 'q1, q1' } });
    fireEvent.click(apply);
    expect(a.getByRole('alert')).toHaveTextContent(/trùng/);
    expect(a.getByText(/3 trạng thái/)).toBeInTheDocument();
    fireEvent.change(states, { target: { value: '{q1, q2, Mới}' } });
    fireEvent.click(apply);
    fireEvent.click(a.getByRole('button', { name: 'Bảng chuyển' }));
    expect(a.getByRole('rowheader', { name: '→ q1' })).toBeInTheDocument();
    expect(a.getByRole('rowheader', { name: '* q2' })).toBeInTheDocument();
    expect(a.getByRole('rowheader', { name: 'Mới' })).toBeInTheDocument();
    expect(a.getByRole('combobox', { name: 'DFA A δ(q1, 1)' })).toHaveValue('q2');
    expect(a.getByRole('combobox', { name: 'DFA A δ(q2, 1)' })).toHaveValue('');
    expect(editor('B').getByText(/3 trạng thái/)).toBeInTheDocument();
  });

  it('điều khiển bảng phân biệt theo vòng và xem các lớp Union-Find', () => {
    render(<Workbench/>);
    run();
    view('Đối chứng thuật toán');
    expect(screen.getByText('3/3 cùng kết luận')).toBeInTheDocument();
    expect(screen.getByRole('heading',{ name:'Các lớp Union-Find' })).toBeInTheDocument();
    const cells = screen.getAllByRole('button', { name: /Vòng 0 · ε/ });
    fireEvent.click(cells[0]);
    expect(screen.getByText(/Vòng 0 · ε · Khác tính chấp nhận/)).toBeInTheDocument();
  });
});
