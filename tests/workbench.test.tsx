import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Workbench from '../src/workbench/Workbench';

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
