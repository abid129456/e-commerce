import { requireRoles } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireRoles("ADMIN");
  const { q = "" } = await searchParams;
  const query = q.trim();
  const users = await prisma.user.findMany({
    where: query ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }] } : undefined,
    orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
  });
  return <main className="container container-wide admin-content"><div className="admin-heading"><div><span className="admin-kicker">SMARTSHOP / PEOPLE</span><h1>Customers & users</h1><p>Account access and role visibility for your team.</p></div></div><section className="admin-panel"><form className="admin-search" method="get"><input name="q" defaultValue={query} placeholder="Search by name or email" aria-label="Search users" /><button>Search</button></form><div className="table-wrap"><table className="admin-table"><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>STATUS</th><th>JOINED</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td><span className="role-pill">{user.role}</span></td><td><span className={`status-pill ${user.status === "ACTIVE" ? "is-active" : "is-blocked"}`}>{user.status.toLowerCase()}</span></td><td>{user.createdAt.toLocaleDateString()}</td></tr>)}</tbody></table>{users.length === 0 && <p className="empty-state">No users matched your search.</p>}</div></section></main>;
}
