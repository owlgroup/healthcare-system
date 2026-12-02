import { Navigate } from "react-router-dom";

/** Legacy /about → homepage research section */
const About = () => <Navigate to="/#about" replace />;

export default About;
