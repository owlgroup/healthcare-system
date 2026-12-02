import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, LayoutDashboard, Menu, Plus } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navItems = [
  { label: "Chức năng", href: "#how-it-works" },
  { label: "Công nghệ AI", href: "#our-care" },
  { label: "SOAP", href: "#soap" },
  { label: "Đối tượng", href: "#audience" },
  { label: "Royal Solution", href: "#royal" },
  { label: "Hợp tác nghiên cứu", href: "#about" },
  { label: "Truy cập miễn phí", href: "#cta" },
];

const LandingHeader = () => {
  const { session } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = location.pathname === "/";
  const user = session?.user;
  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ??
    (user?.user_metadata?.picture as string | undefined);
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const resolveHref = (href: string) => {
    if (href.startsWith("/")) return href;
    return isHome ? href : `/${href}`;
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="lr-header">
      <div className="container nav">
        <Link to="/" className="logo">
          <i>
            <Plus size={14} />
          </i>
          Rcare Plus
        </Link>
        <nav className={`nav-links${menuOpen ? " open" : ""}`} id="navLinks">
          {navItems.map((item) => (
            <a key={item.label} href={resolveHref(item.href)} onClick={closeMenu}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Avatar className="h-9 w-9 cursor-pointer border border-border hover:ring-2 hover:ring-primary/30 transition-shadow">
                    <AvatarImage src={avatarUrl} alt={displayName} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {initials || "?"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-3 py-2 border-b">
                  <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                  {user.email && displayName !== user.email && (
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  )}
                </div>
                <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                  <Link to="/account">
                    <LayoutDashboard className="h-4 w-4" />
                    Khu vực của bạn
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/login" className="login">
              Đăng nhập
            </Link>
          )}
          <Link to="/signup" className="btn btn-primary">
            Bắt đầu
          </Link>
          <button
            type="button"
            className="menu-btn"
            id="menuBtn"
            aria-label="Mở menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Menu size={26} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default LandingHeader;
