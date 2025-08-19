class GameScheduler {
    constructor() {
        this.teams = Array.from({length: 9}, (_, i) => i + 1);
        this.games = ['A', 'B', 'C', 'D', 'E'];
    }
    
    generateAllMatchups() {
        const matchups = [];
        for (let i = 0; i < this.teams.length; i++) {
            for (let j = i + 1; j < this.teams.length; j++) {
                matchups.push({
                    teams: [this.teams[i], this.teams[j]],
                    game: null
                });
            }
        }
        return this.shuffleArray(matchups);
    }
    
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    
    assignGamesToMatchups(matchups) {
        const teamGameCounts = {};
        this.teams.forEach(team => {
            teamGameCounts[team] = {};
            this.games.forEach(game => {
                teamGameCounts[team][game] = 0;
            });
        });
        
        matchups.forEach(matchup => {
            const [team1, team2] = matchup.teams;
            const eligibleGames = this.games.filter(game => 
                teamGameCounts[team1][game] < 2 && 
                teamGameCounts[team2][game] < 2
            );
            
            if (eligibleGames.length > 0) {
                const gameCounts = eligibleGames.map(game => ({
                    game,
                    count: teamGameCounts[team1][game] + teamGameCounts[team2][game]
                }));
                gameCounts.sort((a, b) => a.count - b.count);
                
                const selectedGame = gameCounts[0].game;
                matchup.game = selectedGame;
                teamGameCounts[team1][selectedGame]++;
                teamGameCounts[team2][selectedGame]++;
            }
        });
        
        return matchups;
    }
    
    createRounds(matchups) {
        const unscheduledMatchups = [...matchups];
        const schedule = [];
        let roundNumber = 1;
        
        while (unscheduledMatchups.length > 0) {
            const round = {
                round: roundNumber,
                games: {}
            };
            
            this.games.forEach(game => {
                round.games[game] = [];
            });
            
            const usedTeams = new Set();
            const usedGames = new Set();
            
            // First pass: try to schedule one match per game type
            for (const game of this.games) {
                const matchupIndex = unscheduledMatchups.findIndex(matchup => {
                    const [team1, team2] = matchup.teams;
                    return matchup.game === game && 
                           !usedTeams.has(team1) && 
                           !usedTeams.has(team2);
                });
                
                if (matchupIndex !== -1) {
                    const matchup = unscheduledMatchups[matchupIndex];
                    const [team1, team2] = matchup.teams;
                    round.games[game].push(matchup.teams);
                    usedTeams.add(team1);
                    usedTeams.add(team2);
                    usedGames.add(game);
                    unscheduledMatchups.splice(matchupIndex, 1);
                }
            }
            
            // Second pass: try to fill in remaining matches
            for (let i = unscheduledMatchups.length - 1; i >= 0; i--) {
                const matchup = unscheduledMatchups[i];
                const [team1, team2] = matchup.teams;
                const game = matchup.game;
                
                if (!usedTeams.has(team1) && 
                    !usedTeams.has(team2) && 
                    !usedGames.has(game)) {
                    round.games[game].push(matchup.teams);
                    usedTeams.add(team1);
                    usedTeams.add(team2);
                    usedGames.add(game);
                    unscheduledMatchups.splice(i, 1);
                }
            }
            
            // Add bye rounds
            const byeTeams = this.teams.filter(team => !usedTeams.has(team));
            if (byeTeams.length > 0) {
                round.games['Bye'] = byeTeams.map(team => [team]);
            }
            
            schedule.push(round);
            roundNumber++;
        }
        
        return schedule;
    }
    
    generateSchedule() {
        const allMatchups = this.generateAllMatchups();
        const matchupsWithGames = this.assignGamesToMatchups(allMatchups);
        const schedule = this.createRounds(matchupsWithGames);
        return schedule;
    }
}

// Web Worker message handler
self.onmessage = function(e) {
    const { attempts } = e.data;
    const scheduler = new GameScheduler();
    let bestSchedule = null;
    let minRounds = Infinity;
    
    for (let i = 0; i < attempts; i++) {
        if (i % 10 === 0) {
            self.postMessage({ type: 'progress', progress: Math.floor((i / attempts) * 100) });
        }
        
        const schedule = scheduler.generateSchedule();
        if (schedule.length < minRounds) {
            minRounds = schedule.length;
            bestSchedule = schedule;
        }
    }
    
    self.postMessage({ 
        type: 'complete', 
        schedule: bestSchedule, 
        rounds: minRounds 
    });
};
