export default function ShopLoading() {
  return <main className="commerce-page shop-page" aria-busy="true" aria-label="Loading catalog"><div className="commerce-intro"><div className="commerce-skeleton skeleton-title" /><div className="commerce-skeleton skeleton-copy" /></div><div className="catalog-grid">{Array.from({ length: 8 }, (_, index) => <div className="catalog-card commerce-skeleton-card" key={index}><div className="commerce-skeleton skeleton-image" /><div className="commerce-skeleton skeleton-copy" /><div className="commerce-skeleton skeleton-copy short" /></div>)}</div></main>;
}
