import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="relative overflow-hidden">
      {/* Large footer text */}
      <div className="py-20 border-t border-border">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold leading-tight">
              StackLend is the value creation engine for the decentralized economy
            </h2>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-10"
            >
              <Button variant="hero" size="lg" className="group">
                <span>Start Building</span>
                <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Footer links */}
      <div className="py-16 border-t border-border">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start gap-12">
            <div className="max-w-sm">
              <motion.div 
                className="flex items-center gap-3 mb-6"
                whileHover={{ scale: 1.02 }}
              >
                <div className="w-9 h-9 bg-primary flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-primary-foreground" fill="currentColor">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" stroke="currentColor" fill="none"/>
                  </svg>
                </div>
                <span className="text-foreground font-bold text-xl tracking-tight">StackLend</span>
              </motion.div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                The first cross-chain lending protocol on Stacks. Borrow USDCx using collateral from any supported blockchain.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-12 md:gap-16">
              {[
                { title: "Protocol", links: ["Launch App", "Dashboard", "Analytics"] },
                { title: "Resources", links: ["Documentation", "Whitepaper", "GitHub"] },
                { title: "Community", links: ["Twitter", "Discord", "Telegram"] },
              ].map((section) => (
                <div key={section.title}>
                  <h4 className="text-sm uppercase tracking-[0.2em] font-bold mb-5">{section.title}</h4>
                  <ul className="space-y-3">
                    {section.links.map((link) => (
                      <li key={link}>
                        <a href="#" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                          {link}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-16 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <span className="text-muted-foreground text-sm">
              © 2025 StackLend. All rights reserved.
            </span>
            <div className="flex gap-8">
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors text-sm">Terms</a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors text-sm">Privacy</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
