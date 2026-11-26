export default function Pagination({ page, pageSize, total, onPage }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="pagination">
      <span>
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </span>
      <div className="pager">
        <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="btn btn-secondary btn-sm" disabled={page === pageCount} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
