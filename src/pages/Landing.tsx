import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  FileText,
  Heart,
  Lock,
  Mic,
  ScanText,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
} from "lucide-react";
import LandingHeader from "@/components/landing/LandingHeader";
import "./landing-royal.css";

const Landing = () => {
  useEffect(() => {
    const root = document.querySelector(".landing-royal");
    const nodes = Array.from(document.querySelectorAll(".landing-royal .reveal"));
    root?.classList.add("js-reveal");

    const reveal = (el: Element) => el.classList.add("in");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(reveal);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            reveal(e.target);
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "40px 0px" },
    );

    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) reveal(el);
      else io.observe(el);
    });

    // Safety: never leave content invisible
    const failSafe = window.setTimeout(() => nodes.forEach(reveal), 1200);
    return () => {
      io.disconnect();
      window.clearTimeout(failSafe);
    };
  }, []);

  return (
    <div className="landing-royal">
      <LandingHeader />

      {/* HERO */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge reveal">ROYAL SOLUTION · AI FOR HEALTHCARE</span>
            <h1 className="reveal d1">
              Giảm gánh nặng ghi chép. <span>Tăng giá trị chăm sóc.</span>
            </h1>
            <p className="hero-lead reveal d2">
              Nền tảng AI hỗ trợ bác sĩ, phòng khám và sinh viên chuyển đổi giọng nói, hình ảnh thành
              văn bản, chuẩn hóa SOAP và phân tích ICD-10 Việt Nam.
            </p>
            <p className="royal-credit reveal">
              Một sản phẩm công nghệ của Royal Solution, hợp tác nghiên cứu AI-EHR cùng HIVNS.
            </p>
            <div className="hero-actions reveal d3">
              <Link to="/signup" className="btn btn-primary">
                Bắt đầu ngay <ArrowRight size={18} />
              </Link>
              <a href="#how-it-works" className="btn btn-outline">
                Khám phá công nghệ
              </a>
            </div>
          </div>
          <div className="hero-visual reveal d2">
            <div className="hero-box">
              <span className="lr-ring r1" aria-hidden />
              <span className="lr-ring r2" aria-hidden />
              <span className="lr-ring r3" aria-hidden />
              <div className="center">
                <div className="icon-wrap">
                  {/* Exact paths from rcare-plus-royal-solution.html sprite #i-steth */}
                  <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
                    <path d="M8 15a6 6 0 0 0 12 0v-3" />
                    <circle cx="20" cy="10" r="2" />
                  </svg>
                </div>
                <p>AI Clinical Documentation</p>
              </div>
            </div>
            <div className="hero-tag">
              <span className="dot">
                {/* Exact paths from HTML sprite #i-shield */}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <div>
                <b>Miễn phí sử dụng</b>
                <small>Dành cho cộng đồng y khoa</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROYAL */}
      <section id="royal" className="royal-section">
        <div className="container royal-grid">
          <div>
            <span className="royal-kicker">ROYAL SOLUTION</span>
            <h2>Công nghệ kiến tạo giá trị cho y tế.</h2>
            <p>
              Thông qua Rcare Plus, Royal Solution hướng đến việc đưa trí tuệ nhân tạo vào thực tiễn
              chăm sóc sức khỏe, giúp bác sĩ giảm gánh nặng ghi chép và dành nhiều thời gian hơn cho
              bệnh nhân.
            </p>
            <p>
              Hợp tác nghiên cứu cùng Healthcare Information Vietnam (HIVNS), Royal Solution hướng đến
              xây dựng giải pháp AI-EHR miễn phí, dễ tiếp cận cho cộng đồng y khoa, phòng khám và sinh
              viên.
            </p>
            <a className="btn btn-primary" href="#how-it-works">
              Khám phá giải pháp Rcare Plus
            </a>
          </div>
          <div>
            <div className="royal-video">
              <Video size={56} aria-hidden />
              <strong>Royal Solution</strong>
              <span>Video giới thiệu doanh nghiệp</span>
              <small>Video sẽ được bổ sung khi có tư liệu chính thức.</small>
            </div>
            <p className="video-caption">Royal Solution · Technology for Healthcare</p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="how">
        <div className="container">
          <div className="title-c reveal">
            <h2>Cách thức hoạt động</h2>
            <div className="bar" />
          </div>
          <div className="cards3">
            <div className="card-how reveal">
              <div className="ic pink">
                <Mic size={28} />
              </div>
              <h3>Speech-to-Text</h3>
              <p>
                Chuyển đổi giọng nói và nội dung trao đổi lâm sàng thành văn bản để kiểm tra và hiệu
                chỉnh.
              </p>
            </div>
            <div className="card-how reveal d1">
              <div className="ic blue">
                <ScanText size={28} />
              </div>
              <h3>Image-to-Text</h3>
              <p>
                Ứng dụng OCR và AI để trích xuất văn bản từ hồ sơ giấy, phiếu khám và tài liệu y tế.
              </p>
            </div>
            <div className="card-how reveal d2">
              <div className="ic pink">
                <FileText size={28} />
              </div>
              <h3>AI-Powered SOAP</h3>
              <p>Tổ chức thông tin lâm sàng thành bản nháp SOAP có cấu trúc để bác sĩ xác nhận.</p>
            </div>
          </div>
        </div>
      </section>

      {/* OUR CARE */}
      <section id="our-care" className="care">
        <div className="container care-grid">
          <div className="mosaic reveal">
            <div className="tile sq">
              <Stethoscope size={64} />
            </div>
            <div className="stack">
              <div className="pcard">
                <b>ICD-10</b>
                <span>Chuẩn áp dụng tại Việt Nam</span>
              </div>
              <div className="tile rect">
                <Heart size={48} />
              </div>
            </div>
            <div className="span2">
              <div className="pcard big">
                <i>
                  <Lock size={22} />
                </i>
                <div>
                  <b>Miễn phí</b>
                  <span>Tiếp cận công nghệ AI</span>
                </div>
              </div>
            </div>
          </div>
          <div>
            <h2 className="reveal">
              Công nghệ hỗ trợ,
              <br />
              con người quyết định.
            </h2>
            <div className="feat reveal d1">
              <div className="ic">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3>AI hỗ trợ mã hóa ICD-10</h3>
                <p>
                  Trích xuất chẩn đoán đã ghi nhận, tra cứu và đề xuất mã ICD-10 áp dụng tại Việt Nam.
                </p>
              </div>
            </div>
            <div className="feat reveal d2">
              <div className="ic">
                <Users size={20} />
              </div>
              <div>
                <h3>Bác sĩ kiểm soát kết quả</h3>
                <p>
                  Kiểm tra, hiệu chỉnh và xác nhận bản nháp; AI không thay thế quyết định chuyên môn.
                </p>
              </div>
            </div>
            <div className="feat reveal d3">
              <div className="ic">
                <Heart size={20} />
              </div>
              <div>
                <h3>Lấy bệnh nhân làm trung tâm</h3>
                <p>
                  Giảm nhập liệu lặp lại, hạn chế bỏ sót thông tin và dành thêm thời gian lắng nghe
                  bệnh nhân.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SOAP */}
      <section className="stories" id="soap">
        <div className="container">
          <div className="title-c reveal">
            <h2>SOAP – Chuẩn hóa ghi chép lâm sàng</h2>
            <p>
              AI tổ chức thông tin đã ghi nhận thành bốn thành phần. Dữ liệu thiếu cần được đánh dấu,
              không tự suy diễn.
            </p>
            <div className="bar" />
          </div>
          <div className="soap-grid">
            <article className="card-how reveal">
              <div className="ic pink">S</div>
              <h3>Subjective – Chủ quan</h3>
              <p>Lý do khám, triệu chứng, bệnh sử và thông tin do bệnh nhân cung cấp.</p>
            </article>
            <article className="card-how reveal">
              <div className="ic pink">O</div>
              <h3>Objective – Khách quan</h3>
              <p>Dấu hiệu sinh tồn, kết quả thăm khám, xét nghiệm và dữ liệu đo lường.</p>
            </article>
            <article className="card-how reveal">
              <div className="ic pink">A</div>
              <h3>Assessment – Đánh giá</h3>
              <p>Nhận định, vấn đề sức khỏe và chẩn đoán được bác sĩ ghi nhận.</p>
            </article>
            <article className="card-how reveal">
              <div className="ic pink">P</div>
              <h3>Plan – Kế hoạch</h3>
              <p>Kế hoạch điều trị, chỉ định, tư vấn, theo dõi và tái khám.</p>
            </article>
          </div>
          <p className="section-note">
            Bác sĩ kiểm tra và xác nhận nội dung cuối cùng trước khi sử dụng trong hồ sơ lâm sàng.
          </p>
        </div>
      </section>

      {/* AUDIENCE */}
      <section className="care" id="audience">
        <div className="container">
          <div className="title-c reveal">
            <h2>AI dành cho cộng đồng y khoa</h2>
            <div className="bar" />
          </div>
          <div className="cards3">
            <article className="card-how reveal">
              <div className="ic pink">
                <Stethoscope size={28} />
              </div>
              <h3>Bác sĩ và nhân viên y tế</h3>
              <p>
                Tập trung lắng nghe, thăm khám và tương tác với bệnh nhân thay vì phải liên tục ghi
                chép.
              </p>
            </article>
            <article className="card-how reveal">
              <div className="ic pink">
                <Heart size={28} />
              </div>
              <h3>Phòng khám quy mô nhỏ</h3>
              <p>
                Tiếp cận công nghệ AI miễn phí, trải nghiệm số hóa và chuẩn hóa thông tin lâm sàng.
              </p>
            </article>
            <article className="card-how reveal">
              <div className="ic pink">
                <Users size={28} />
              </div>
              <h3>Sinh viên ngành y tế</h3>
              <p>
                Thực hành chuyển đổi ghi âm, phân tích ca bệnh, xây dựng SOAP, tra cứu ICD-10 và đánh
                giá kết quả AI bằng dữ liệu mô phỏng hoặc đã khử định danh.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="stories" id="about">
        <div className="container">
          <div className="title-c reveal">
            <h2>Hợp tác nghiên cứu Royal Solution &amp; HIVNS</h2>
            <div className="bar" />
          </div>
          <div className="about-copy reveal">
            <p>
              Rcare Plus là sản phẩm công nghệ AI-EHR được hợp tác nghiên cứu bởi Royal Solution và
              Healthcare Information Vietnam (HIVNS), hướng đến việc đưa trí tuệ nhân tạo đến gần hơn
              với cộng đồng y khoa thông qua nền tảng miễn phí phục vụ chăm sóc bệnh nhân, học tập và
              nghiên cứu.
            </p>
            <h3>Trí tuệ nhân tạo có trách nhiệm</h3>
            <p>
              Tôn trọng quyền riêng tư và sự đồng ý của bệnh nhân khi ghi âm hoặc xử lý dữ liệu. Kết
              quả AI cần được người có chuyên môn kiểm tra; nền tảng không thay thế bác sĩ và không tự
              quyết định chẩn đoán hay điều trị.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="cta" className="cta-wrap">
        <div className="container">
          <div className="cta reveal">
            <h2>Less Documentation. More Patient Care.</h2>
            <p>
              Cùng Royal Solution và HIVNS khám phá công nghệ AI phục vụ y tế, đào tạo và nghiên cứu.
            </p>
            <Link to="/signup" className="btn">
              Trải nghiệm miễn phí <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lr-footer">
        <div className="container foot">
          <div className="brand">
            <b>Rcare Plus</b>
            <p>AI for Healthcare · Education · Research</p>
          </div>
          <nav>
            <Link to="/support">Hỗ trợ</Link>
            <a href="#">Quyền riêng tư</a>
            <a href="#">Điều khoản</a>
          </nav>
          <p className="copy">Rcare Plus · Royal Solution | Research collaboration: HIVNS</p>
        </div>
      </footer>

    </div>
  );
};

export default Landing;
