import { useNavigate, useLocation } from "react-router-dom";

const Navbar = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const goDSA = () => navigate("/questions");

    return (
        <nav className="navbar-container">
            <div className="navbar-brand">Random Algo</div>
            <div className="navbar-links" role="navigation" aria-label="Main">
                <span
                    role="button"
                    tabIndex={0}
                    className={`nav-tile ${pathname === "/questions" ? "active" : ""}`}
                    onClick={goDSA}
                    onKeyDown={(e) => (e.key === "Enter" ? goDSA() : null)}
                >
                    DSA
                </span>
                <span className="nav-tile hld">HLD</span>
            </div>
        </nav>
    );
};

export default Navbar;